import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  buildLaoshiSystemInstruction,
  sanitizeLaoshiChatRequest,
} from './src/utils/laoshiPrompt';
import {
  GeminiTtsModel,
  TtsRequestPayload,
  buildTtsCacheKey,
  getTtsModelOrder,
  sanitizeTtsRequest,
} from './src/utils/ttsConfig';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Module-scope v1beta audio client for Gemini 3.8 TTS (per gemini-api speech_and_audio reference)
const initialApiKey = process.env.GEMINI_API_KEY?.trim();
const audioAi: GoogleGenAI | null =
  initialApiKey && initialApiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: initialApiKey,
        apiVersion: 'v1beta',
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      })
    : null;

// Bounded server-side LRU + persistent disk cache for generated WAV clips so replays survive restarts
const MAX_TTS_CACHE_ITEMS = 160;
const TTS_DISK_CACHE_DIR = '/tmp/hanyu-tts-cache';
const TTS_RATE_LIMIT_COOLDOWN_MS = 25_000;
const ttsWavCache = new Map<string, Buffer>();
const ttsInFlight = new Map<string, Promise<Buffer>>();
const ttsModelCooldownUntil: Partial<Record<GeminiTtsModel, number>> = {};

// Serialize uncached upstream TTS calls with a small pacing gap to prevent burst 429s
let ttsQueueTail: Promise<unknown> = Promise.resolve();
let lastUpstreamTtsAt = 0;

function enqueueUpstreamTts<T>(task: () => Promise<T>): Promise<T> {
  const run = ttsQueueTail
    .catch(() => undefined)
    .then(async () => {
      const waitMs = Math.max(0, 220 - (Date.now() - lastUpstreamTtsAt));
      if (waitMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
      lastUpstreamTtsAt = Date.now();
      return task();
    });
  ttsQueueTail = run.catch(() => undefined);
  return run;
}

function getDiskCachePath(cacheKey: string): string {
  const hash = crypto.createHash('sha256').update(cacheKey).digest('hex');
  return path.join(TTS_DISK_CACHE_DIR, `${hash}.wav`);
}

function readDiskTtsCache(cacheKey: string): Buffer | null {
  try {
    const filePath = getDiskCachePath(cacheKey);
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    if (buf.length > 44 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
      return buf;
    }
    return null;
  } catch {
    return null;
  }
}

function writeDiskTtsCache(cacheKey: string, wav: Buffer): void {
  try {
    if (!fs.existsSync(TTS_DISK_CACHE_DIR)) {
      fs.mkdirSync(TTS_DISK_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(getDiskCachePath(cacheKey), wav);
  } catch {
    // Best-effort disk cache; never fail the request if /tmp is unavailable
  }
}

function setTtsCache(key: string, wav: Buffer): void {
  if (ttsWavCache.has(key)) {
    ttsWavCache.delete(key);
  }
  ttsWavCache.set(key, wav);
  if (ttsWavCache.size > MAX_TTS_CACHE_ITEMS) {
    const oldestKey = ttsWavCache.keys().next().value;
    if (oldestKey) {
      ttsWavCache.delete(oldestKey);
    }
  }
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getHttpStatusFromError(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { status?: number; statusCode?: number; code?: number };
  return e.status ?? e.statusCode ?? (typeof e.code === 'number' ? e.code : undefined);
}

function isRateLimitError(err: unknown): boolean {
  const status = getHttpStatusFromError(err);
  if (status === 429) return true;
  const msg = err instanceof Error ? err.message : '';
  return msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429');
}

async function callSingleTtsModel(
  client: GoogleGenAI,
  model: GeminiTtsModel,
  payload: TtsRequestPayload
): Promise<Buffer> {
  const interaction = await client.interactions.create({
    model,
    input: [
      {
        type: 'text',
        text: payload.text,
        annotations: [
          {
            type: 'speech_metadata',
            style: payload.stylePrompt,
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: payload.language,
          voice: payload.voice,
        },
      ],
    },
    store: false,
  });

  const base64Audio = interaction.output_audio?.data;
  if (!base64Audio) {
    throw new Error('EMPTY_TTS_AUDIO');
  }
  return Buffer.from(base64Audio, 'base64');
}

async function generateGeminiTtsWav(
  client: GoogleGenAI,
  payload: TtsRequestPayload
): Promise<Buffer> {
  const models = getTtsModelOrder(payload.stylePreset, ttsModelCooldownUntil);
  let lastError: unknown = null;

  for (const model of models) {
    try {
      return await callSingleTtsModel(client, model, payload);
    } catch (err) {
      lastError = err;
      const status = getHttpStatusFromError(err);
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (isRateLimitError(err)) {
        ttsModelCooldownUntil[model] = Date.now() + TTS_RATE_LIMIT_COOLDOWN_MS;
      }
      // Automatically fail over to the next Gemini 3.8 TTS model pool
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }

  // One final polite retry on the preferred model after short backoff
  if (isRateLimitError(lastError)) {
    await new Promise((resolve) => setTimeout(resolve, 1400));
    return callSingleTtsModel(client, models[0], payload);
  }

  throw lastError;
}

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  input: string,
  systemInstruction: string
): Promise<string> {
  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      return text;
    } catch (err) {
      lastError = err;
      const status = getHttpStatusFromError(err);
      // Do not retry client-side auth/argument errors
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Health probe
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'hanyu-laoshi-server' });
  });

  // Fast local Hanzi stroke-order JSON backed by hanzi-writer-data (prevents CDN flakiness)
  app.get('/api/hanzi-data/:char', (req, res) => {
    const rawChar = req.params.char || '';
    if (!/^[\u3400-\u9FFF]$/.test(rawChar)) {
      res.status(400).json({ error: 'Karakter Hanzi tidak valid.' });
      return;
    }

    const dataPath = path.resolve(
      __dirname,
      'node_modules',
      'hanzi-writer-data',
      `${rawChar}.json`
    );
    if (!fs.existsSync(dataPath)) {
      res.status(404).json({ error: 'Data goresan karakter tidak ditemukan.' });
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.sendFile(dataPath);
  });

  // Gemini AI Studio Neural TTS endpoint (gemini-3.8-flash-lite-tts on v1beta)
  app.post('/api/tts', async (req, res) => {
    const validated = sanitizeTtsRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    if (!audioAi) {
      res.status(503).json({
        error:
          'Suara AI Studio belum aktif karena kunci API Gemini belum tersedia di pengaturan server (Settings > Secrets).',
      });
      return;
    }

    const payload = validated.data;
    const cacheKey = buildTtsCacheKey(payload);
    const cached = ttsWavCache.get(cacheKey) ?? readDiskTtsCache(cacheKey);
    if (cached) {
      // Refresh LRU position
      setTtsCache(cacheKey, cached);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(cached);
      return;
    }

    try {
      let pending = ttsInFlight.get(cacheKey);
      if (!pending) {
        pending = enqueueUpstreamTts(() => generateGeminiTtsWav(audioAi, payload))
          .then((wav) => {
            setTtsCache(cacheKey, wav);
            writeDiskTtsCache(cacheKey, wav);
            return wav;
          })
          .finally(() => {
            ttsInFlight.delete(cacheKey);
          });
        ttsInFlight.set(cacheKey, pending);
      }

      const wavBuffer = await pending;
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const status = getHttpStatusFromError(err);
      const errMessage = err instanceof Error ? err.message : '';
      console.error('Gemini TTS error:', status ?? 'unknown', errMessage);

      if (status === 403 || status === 401 || errMessage.includes('API_KEY_INVALID')) {
        res.status(502).json({
          error:
            'Kunci API Gemini tidak valid atau ditolak saat membuat suara AI Studio.',
        });
        return;
      }

      if (status === 429 || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Batas kuota suara AI Studio tercapai sementara. Tunggu sebentar lalu coba lagi.',
        });
        return;
      }

      res.status(502).json({
        error: 'Gagal membuat suara AI Studio sementara. Coba ketuk putar lagi ya.',
      });
    }
  });

  // Fase 6: Server-side Laoshi AI Context-Aware Tutor endpoint
  app.post('/api/laoshi-chat', async (req, res) => {
    const validated = sanitizeLaoshiChatRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan Laoshi AI belum terhubung karena kunci API Gemini belum tersedia di pengaturan server (Settings > Secrets).',
      });
      return;
    }

    const { message, history, learningContext } = validated.data;
    const systemInstruction = buildLaoshiSystemInstruction(learningContext);

    const formattedInput =
      history.length > 0
        ? [
            'Riwayat percakapan sebelumnya antara Pelajar dan Bao Laoshi:',
            ...history.map(
              (turn) =>
                `${turn.role === 'user' ? 'Pelajar' : 'Bao Laoshi'}: ${turn.text}`
            ),
            '',
            `Pesan terbaru dari Pelajar: ${message}`,
          ].join('\n')
        : message;

    try {
      const reply = await callGeminiWithRetry(ai, formattedInput, systemInstruction);
      res.json({ reply });
    } catch (err) {
      const status = getHttpStatusFromError(err);
      const errMessage = err instanceof Error ? err.message : '';
      console.error('Laoshi AI Gemini error:', status ?? 'unknown', errMessage);

      if (status === 403 || status === 401 || errMessage.includes('API_KEY_INVALID')) {
        res.status(502).json({
          error:
            'Kunci API Gemini ditolak atau tidak valid. Silakan periksa kunci API di panel Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || errMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Bao Laoshi sedang menerima terlalu banyak pertanyaan (batas kuota API tercapai). Tunggu sebentar lalu coba lagi.',
        });
        return;
      }

      res.status(502).json({
        error:
          'Maaf, koneksi ke Bao Laoshi sedang terganggu. Tekan Coba Lagi beberapa saat lagi ya.',
      });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output tidak ditemukan.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hanyu server running at http://localhost:${PORT}`);
  });
}

void startServer();
