import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useLearningContext } from '../../context/LearningContext';
import { LaoshiChatMessage, PandaMood } from '../../types/app';
import {
  buildAutoDiagnosisPrompt,
  LAOSHI_QUICK_ACTIONS,
} from '../../utils/laoshiPrompt';
import { PandaMiniAvatar } from '../mascot/PandaMascot';

interface LaoshiFabProps {
  inLesson?: boolean;
}

/**
 * Safely renders simple **bold** and *italic* emphasis from Bao Laoshi replies
 * using pure React elements (never dangerouslySetInnerHTML).
 */
function renderFormattedChatText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {tokens.map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
              <strong key={idx} className="font-extrabold text-ink-900">
                {part.slice(2, -2)}
              </strong>
            );
          }
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <em key={idx} className="italic text-bamboo-700 font-semibold">
                {part.slice(1, -1)}
              </em>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

function createWelcomeMessage(unitTitle: string, vocabCount: number): LaoshiChatMessage {
  return {
    id: 'welcome-bao',
    role: 'assistant',
    text: `Halo! Aku Bao Laoshi. Kita sedang fokus di unit "${unitTitle}" (${vocabCount} kosakata aktif). Ada yang bikin penasaran soal nada, tata bahasa, atau contoh kalimat baru? Ketuk tombol cepat di bawah atau tulis pertanyaanmu ya!`,
    createdAt: new Date().toISOString(),
  };
}

export const LaoshiFab: React.FC<LaoshiFabProps> = ({ inLesson = false }) => {
  const {
    snapshot,
    isLaoshiOpen,
    hasUnreadMistake,
    openLaoshiChat,
    closeLaoshiChat,
  } = useLearningContext();

  const [messages, setMessages] = useState<LaoshiChatMessage[]>(() => [
    createWelcomeMessage(
      snapshot.currentUnitTitle,
      snapshot.masteredVocabulary.length
    ),
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    retryPrompt: string;
    retryIsAuto?: boolean;
  } | null>(null);

  const diagnosedAttemptIdRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef<LaoshiChatMessage[]>(messages);
  messagesRef.current = messages;

  const scrollToBottom = useCallback(() => {
    window.setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  useEffect(() => {
    if (isLaoshiOpen) {
      scrollToBottom();
    }
  }, [messages, isLoading, isLaoshiOpen, scrollToBottom]);

  const sendMessageToLaoshi = useCallback(
    async (
      promptText: string,
      options?: { isAutoDiagnosis?: boolean; hideUserBubble?: boolean }
    ) => {
      const trimmed = promptText.trim();
      if (!trimmed) return;

      setErrorState(null);
      setIsLoading(true);

      const historyPayload = messagesRef.current
        .filter((m) => m.id !== 'welcome-bao')
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      if (!options?.hideUserBubble) {
        const userMsg: LaoshiChatMessage = {
          id: `user-${Date.now()}`,
          role: 'user',
          text: trimmed,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, userMsg]);
      }

      try {
        const response = await fetch('/api/laoshi-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            learningContext: snapshot,
          }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          reply?: string;
          error?: string;
        };

        if (!response.ok || !payload.reply) {
          throw new Error(
            payload.error ||
              'Bao Laoshi belum bisa menjawab sekarang. Silakan coba lagi.'
          );
        }

        const assistantMsg: LaoshiChatMessage = {
          id: `bao-${Date.now()}`,
          role: 'assistant',
          text: payload.reply,
          createdAt: new Date().toISOString(),
          isAutoDiagnosis: options?.isAutoDiagnosis,
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Koneksi ke Bao Laoshi terputus. Coba lagi sebentar ya.';
        setErrorState({
          message,
          retryPrompt: trimmed,
          retryIsAuto: options?.isAutoDiagnosis,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [snapshot]
  );

  // Fase 6 Requirement: If lastExerciseAttempt.isCorrect === false, Bao Laoshi
  // automatically opens the chat by diagnosing the user's mistake!
  useEffect(() => {
    if (!isLaoshiOpen || isLoading) return;
    const attempt = snapshot.lastExerciseAttempt;
    if (!attempt || attempt.isCorrect) return;
    if (diagnosedAttemptIdRef.current === attempt.attemptId) return;

    diagnosedAttemptIdRef.current = attempt.attemptId;
    const autoPrompt = buildAutoDiagnosisPrompt(attempt);
    void sendMessageToLaoshi(autoPrompt, {
      isAutoDiagnosis: true,
      hideUserBubble: true,
    });
  }, [isLaoshiOpen, isLoading, snapshot.lastExerciseAttempt, sendMessageToLaoshi]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;
    const text = inputValue;
    setInputValue('');
    void sendMessageToLaoshi(text);
  };

  const handleResetChat = () => {
    setErrorState(null);
    setMessages([
      createWelcomeMessage(
        snapshot.currentUnitTitle,
        snapshot.masteredVocabulary.length
      ),
    ]);
  };

  const laoshiMood: PandaMood = isLoading
    ? 'thinking'
    : errorState
      ? 'sad'
      : snapshot.lastExerciseAttempt && !snapshot.lastExerciseAttempt.isCorrect
        ? 'teacher'
        : 'happy';

  return (
    <>
      {/* Floating Panda Button (accessible both on main tabs and inside lessons) */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 w-full max-w-5xl pointer-events-none z-[60] px-4 sm:px-6 flex justify-end ${
          inLesson ? 'bottom-[136px] lg:bottom-6' : 'bottom-[82px]'
        }`}
      >
        <motion.button
          type="button"
          onClick={openLaoshiChat}
          aria-label={
            hasUnreadMistake
              ? 'Buka Laoshi AI untuk bedah kesalahan soal terakhirmu bersama Bao Laoshi'
              : 'Buka chat Laoshi AI bersama Bao Laoshi'
          }
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.93 }}
          className={`pointer-events-auto relative rounded-full bg-cream-50 border-2 border-bamboo-600 border-b-4 active:border-b-2 active:translate-y-[2px] shadow-md flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-bamboo-400/60 ${
            inLesson ? 'w-12 h-12' : 'w-14 h-14'
          }`}
        >
          <PandaMiniAvatar size={inLesson ? 36 : 42} />
          <span
            aria-hidden="true"
            className={`absolute -top-1 -right-1 w-6 h-6 rounded-full border-2 border-ink-900 flex items-center justify-center font-extrabold text-[11px] ${
              hasUnreadMistake
                ? 'bg-coral-500 text-white animate-bounce'
                : 'bg-honey-500 text-ink-900'
            }`}
          >
            {hasUnreadMistake ? (
              '!'
            ) : (
              <MessageCircle className="w-3.5 h-3.5 fill-ink-900" />
            )}
          </span>
        </motion.button>
      </div>

      {/* Live Context-Aware Laoshi AI Bottom Sheet */}
      <AnimatePresence>
        {isLaoshiOpen && (
          <div className="fixed inset-0 z-[70] flex items-end justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeLaoshiChat}
              className="fixed inset-0 bg-ink-900/55"
            />

            {/* Chat Sheet */}
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="laoshi-sheet-title"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative z-10 w-full max-w-lg bg-cream-50 rounded-t-3xl border-t-2 border-x-2 border-cream-300 shadow-2xl h-[86dvh] max-h-[720px] flex flex-col overflow-hidden"
            >
              {/* Drag Handle & Header */}
              <div className="px-4 pt-3 pb-3 bg-white border-b border-cream-300 shrink-0">
                <div
                  aria-hidden="true"
                  className="w-11 h-1.5 bg-cream-300 rounded-full mx-auto mb-3"
                />

                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center shrink-0 ${
                        laoshiMood === 'thinking'
                          ? 'bg-honey-50 border-honey-300'
                          : laoshiMood === 'sad'
                            ? 'bg-coral-50 border-coral-300'
                            : 'bg-bamboo-50 border-bamboo-300'
                      }`}
                    >
                      <PandaMiniAvatar size={36} />
                    </div>
                    <div className="min-w-0">
                      <h2
                        id="laoshi-sheet-title"
                        className="text-base font-extrabold text-ink-900 leading-tight flex items-center gap-1.5"
                      >
                        <span>Bao Laoshi</span>
                        <Sparkles className="w-4 h-4 text-honey-600 shrink-0" />
                      </h2>
                      <p className="text-[11px] font-semibold text-ink-500 truncate mt-0.5">
                        {snapshot.currentLevel} · {snapshot.currentUnitTitle} ·{' '}
                        {snapshot.masteredVocabulary.length} kosakata
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleResetChat}
                      aria-label="Mulai ulang obrolan Bao Laoshi"
                      title="Mulai ulang obrolan"
                      className="w-9 h-9 rounded-xl bg-cream-100 hover:bg-cream-200 flex items-center justify-center text-ink-600 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={closeLaoshiChat}
                      aria-label="Tutup panel Laoshi AI"
                      className="w-9 h-9 rounded-xl bg-cream-100 hover:bg-cream-200 flex items-center justify-center text-ink-700 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Subtle Active Mistake Context Strip */}
                {snapshot.lastExerciseAttempt &&
                  !snapshot.lastExerciseAttempt.isCorrect && (
                    <div className="mt-2.5 rounded-2xl bg-coral-50 border border-coral-200 px-3 py-2 text-[11px] text-coral-700 leading-snug">
                      <span className="font-extrabold">Soal terakhir:</span>{' '}
                      {snapshot.lastExerciseAttempt.prompt}
                    </div>
                  )}
              </div>

              {/* Chat Thread Viewport */}
              <div
                role="log"
                aria-live="polite"
                aria-label="Riwayat percakapan bersama Bao Laoshi"
                className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3"
              >
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-wrap break-words ${
                          isUser
                            ? 'bg-bamboo-500 text-white font-medium rounded-br-md'
                            : 'bg-white border-2 border-cream-300 text-ink-900 rounded-bl-md'
                        }`}
                      >
                        {!isUser && (
                          <p className="text-[11px] font-extrabold text-bamboo-600 mb-1">
                            {msg.isAutoDiagnosis
                              ? 'Bao Laoshi · Bedah Jawaban Otomatis'
                              : 'Bao Laoshi'}
                          </p>
                        )}
                        <div className="font-sans">
                          {isUser ? msg.text : renderFormattedChatText(msg.text)}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md bg-white border-2 border-cream-300 px-3.5 py-2.5 flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-bamboo-500 animate-pulse"
                      />
                      <span className="text-xs font-bold text-ink-600">
                        Bao Laoshi sedang memikirkan penjelasan terbaik…
                      </span>
                    </div>
                  </div>
                )}

                {errorState && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-coral-50 border-2 border-coral-300 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start gap-2 text-xs text-coral-700">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <p className="font-semibold leading-relaxed">
                        {errorState.message}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void sendMessageToLaoshi(errorState.retryPrompt, {
                          isAutoDiagnosis: errorState.retryIsAuto,
                          hideUserBubble: true,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-coral-300 text-xs font-bold text-coral-700 hover:bg-coral-100 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Coba Lagi</span>
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Quick Action Chips + Input Composer */}
              <div className="bg-white border-t border-cream-300 px-3.5 pt-2.5 pb-4 space-y-2.5 shrink-0">
                {/* 3 Quick Action Chips */}
                <div
                  aria-label="Pintasan pertanyaan cepat"
                  className="flex flex-wrap gap-1.5"
                >
                  {LAOSHI_QUICK_ACTIONS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessageToLaoshi(chip.prompt)}
                      className="min-h-[32px] px-2.5 py-1 rounded-xl bg-honey-50 hover:bg-honey-100 border border-honey-300 text-[11px] font-bold text-ink-800 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Message Composer */}
                <form
                  onSubmit={handleSubmitForm}
                  className="flex items-center gap-2"
                >
                  <label htmlFor="laoshi-chat-input" className="sr-only">
                    Tulis pertanyaan untuk Bao Laoshi
                  </label>
                  <input
                    id="laoshi-chat-input"
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder="Tanya Bao Laoshi soal Mandarin..."
                    disabled={isLoading}
                    maxLength={800}
                    className="flex-1 min-h-[44px] rounded-2xl bg-cream-50 border-2 border-cream-300 px-3.5 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:border-bamboo-500 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !inputValue.trim()}
                    aria-label="Kirim pesan ke Bao Laoshi"
                    className="w-11 h-11 rounded-2xl bg-bamboo-500 hover:bg-bamboo-600 disabled:bg-cream-300 text-white border-b-4 border-bamboo-700 disabled:border-cream-400 active:border-b-2 active:translate-y-[2px] flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:cursor-default"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
