import {
  CompoundWordExample,
  HanziBankEntry,
  SrsItem,
  SrsQuality,
  UnitData,
  VocabItem,
} from '../types/app';
import { getMasteryLabel } from './srsEngine';

const SINGLE_CJK_REGEX = /^[\u3400-\u9FFF]$/;
const CJK_CHAR_GLOBAL_REGEX = /[\u3400-\u9FFF]/g;

/**
 * Curated beginner-friendly compound words per Hanzi character so every detail modal
 * in Hanzi Bank shows practical everyday compound vocabulary.
 */
const CURATED_COMPOUNDS: Record<string, CompoundWordExample[]> = {
  妈: [
    { hanzi: '妈妈', pinyin: 'māma', meaningId: 'ibu, mama' },
    { hanzi: '姑妈', pinyin: 'gūmā', meaningId: 'bibi (kakak perempuan ayah)' },
    { hanzi: '大妈', pinyin: 'dàmā', meaningId: 'tante / ibu-ibu' },
  ],
  马: [
    { hanzi: '马上', pinyin: 'mǎshàng', meaningId: 'segera, langsung sekarang' },
    { hanzi: '马路', pinyin: 'mǎlù', meaningId: 'jalan raya' },
    { hanzi: '白马', pinyin: 'báimǎ', meaningId: 'kuda putih' },
  ],
  你: [
    { hanzi: '你好', pinyin: 'nǐ hǎo', meaningId: 'halo' },
    { hanzi: '你们', pinyin: 'nǐmen', meaningId: 'kalian' },
    { hanzi: '你的', pinyin: 'nǐ de', meaningId: 'milikmu' },
  ],
  好: [
    { hanzi: '你好', pinyin: 'nǐ hǎo', meaningId: 'halo' },
    { hanzi: '很好', pinyin: 'hěn hǎo', meaningId: 'sangat baik' },
    { hanzi: '好吃', pinyin: 'hǎochī', meaningId: 'enak (makanan)' },
  ],
  谢: [
    { hanzi: '谢谢', pinyin: 'xièxie', meaningId: 'terima kasih' },
    { hanzi: '感谢', pinyin: 'gǎnxiè', meaningId: 'berterima kasih dengan tulus' },
    { hanzi: '多谢', pinyin: 'duōxiè', meaningId: 'terima kasih banyak' },
  ],
  吗: [
    { hanzi: '你好吗', pinyin: 'nǐ hǎo ma', meaningId: 'apa kabarmu?' },
    { hanzi: '好吗', pinyin: 'hǎo ma', meaningId: 'bolehkah? / baik tidak?' },
    { hanzi: '是吗', pinyin: 'shì ma', meaningId: 'benarkah? / iya tah?' },
  ],
  是: [
    { hanzi: '不是', pinyin: 'bú shì', meaningId: 'bukan' },
    { hanzi: '是的', pinyin: 'shì de', meaningId: 'ya, betul' },
    { hanzi: '但是', pinyin: 'dànshì', meaningId: 'tetapi, namun' },
  ],
  老: [
    { hanzi: '老师', pinyin: 'lǎoshī', meaningId: 'guru, pengajar' },
    { hanzi: '老人', pinyin: 'lǎorén', meaningId: 'orang lanjut usia' },
    { hanzi: '老板', pinyin: 'lǎobǎn', meaningId: 'bos, pemilik usaha' },
  ],
  师: [
    { hanzi: '老师', pinyin: 'lǎoshī', meaningId: 'guru, pengajar' },
    { hanzi: '师傅', pinyin: 'shīfu', meaningId: 'master / panggilan sopan ahli' },
    { hanzi: '厨师', pinyin: 'chúshī', meaningId: 'koki, juru masak' },
  ],
  学: [
    { hanzi: '学生', pinyin: 'xuésheng', meaningId: 'pelajar, siswa' },
    { hanzi: '学习', pinyin: 'xuéxí', meaningId: 'belajar' },
    { hanzi: '学校', pinyin: 'xuéxiào', meaningId: 'sekolah' },
  ],
  生: [
    { hanzi: '学生', pinyin: 'xuésheng', meaningId: 'pelajar, siswa' },
    { hanzi: '生日', pinyin: 'shēngrì', meaningId: 'ulang tahun' },
    { hanzi: '生活', pinyin: 'shēnghuó', meaningId: 'kehidupan' },
  ],
  什: [
    { hanzi: '什么', pinyin: 'shénme', meaningId: 'apa' },
    { hanzi: '为什么', pinyin: 'wèishénme', meaningId: 'mengapa, kenapa' },
    { hanzi: '什么时候', pinyin: 'shénme shíhou', meaningId: 'kapan' },
  ],
  么: [
    { hanzi: '什么', pinyin: 'shénme', meaningId: 'apa' },
    { hanzi: '怎么', pinyin: 'zěnme', meaningId: 'bagaimana' },
    { hanzi: '那么', pinyin: 'nàme', meaningId: 'begitu, kalau begitu' },
  ],
};

/**
 * Character-specific stroke & decomposition overrides for individual characters
 * extracted from multi-character vocabulary (e.g. 老师 -> 老, 师).
 */
const SINGLE_CHAR_METADATA: Record<
  string,
  { pinyin: string; meaningId: string; radical: string; phoneticComponent: string; strokes: number; toneLabel: string }
> = {
  谢: {
    pinyin: 'xiè',
    meaningId: 'berterima kasih',
    radical: '讠 (ucapan / kata)',
    phoneticComponent: '射 (shè — memberi)',
    strokes: 12,
    toneLabel: 'Nada 4 (Turun Tajam)',
  },
  老: {
    pinyin: 'lǎo',
    meaningId: 'berpengalaman, tua, guru',
    radical: '耂 (berpengalaman)',
    phoneticComponent: '匕 (tongkat / orang)',
    strokes: 6,
    toneLabel: 'Nada 3 (Turun-Naik)',
  },
  师: {
    pinyin: 'shī',
    meaningId: 'guru, ahli, pembimbing',
    radical: '巾 (kain / panji)',
    phoneticComponent: '帀 (berkeliling membimbing)',
    strokes: 6,
    toneLabel: 'Nada 1 (Datar Tinggi)',
  },
  学: {
    pinyin: 'xué',
    meaningId: 'belajar, menuntut ilmu',
    radical: '子 (anak)',
    phoneticComponent: '冖 (atap sekolah) + percikan ilmu',
    strokes: 8,
    toneLabel: 'Nada 2 (Naik Tegas)',
  },
  生: {
    pinyin: 'shēng',
    meaningId: 'tumbuh, lahir, siswa',
    radical: '生 (tunas tumbuh)',
    phoneticComponent: 'Piktograf tunas keluar dari tanah',
    strokes: 5,
    toneLabel: 'Nada 1 (Datar Tinggi)',
  },
  什: {
    pinyin: 'shén',
    meaningId: 'apa / beragam',
    radical: '亻 (orang)',
    phoneticComponent: '十 (shí — sepuluh)',
    strokes: 4,
    toneLabel: 'Nada 2 (Naik Tegas)',
  },
  么: {
    pinyin: 'me',
    meaningId: 'partikel kata tanya',
    radical: '丿 (goresan miring)',
    phoneticComponent: '厶 (kecil / halus)',
    strokes: 3,
    toneLabel: 'Nada Netral',
  },
};

/**
 * Strictly validate a single CJK Unified Ideograph character (prevents path traversal).
 */
export function isValidSingleCjkChar(char: string): boolean {
  return SINGLE_CJK_REGEX.test(char);
}

/**
 * Extract unique CJK Hanzi characters from any string (preserving order).
 */
export function extractHanziCharacters(text: string): string[] {
  const matches = text.match(CJK_CHAR_GLOBAL_REGEX);
  if (!matches) return [];
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const ch of matches) {
    if (!seen.has(ch)) {
      seen.add(ch);
      unique.push(ch);
    }
  }
  return unique;
}

/**
 * Return the primary single Hanzi character for stroke writing practice from a word or card.
 */
export function getPrimaryPracticeChar(hanziText: string): string {
  const chars = extractHanziCharacters(hanziText);
  return chars[0] ?? '好';
}

/**
 * Collect compound word examples for a given single Hanzi character.
 */
export function getCompoundWordExamples(
  character: string,
  units: UnitData[] = []
): CompoundWordExample[] {
  const curated = CURATED_COMPOUNDS[character] ?? [];
  const seen = new Set(curated.map((c) => c.hanzi));
  const extras: CompoundWordExample[] = [];

  for (const unit of units) {
    for (const vocab of unit.vocabulary) {
      if (vocab.hanzi.includes(character) && vocab.hanzi.length > 1 && !seen.has(vocab.hanzi)) {
        seen.add(vocab.hanzi);
        extras.push({
          hanzi: vocab.hanzi,
          pinyin: vocab.pinyin,
          meaningId: vocab.meaningId,
        });
      }
      if (
        vocab.exampleSentence.hanzi.includes(character) &&
        !seen.has(vocab.exampleSentence.hanzi) &&
        extras.length + curated.length < 4
      ) {
        seen.add(vocab.exampleSentence.hanzi);
        extras.push({
          hanzi: vocab.exampleSentence.hanzi,
          pinyin: vocab.exampleSentence.pinyin,
          meaningId: vocab.exampleSentence.meaningId,
        });
      }
    }
  }

  return [...curated, ...extras].slice(0, 4);
}

/**
 * Build the unlocked Hanzi Bank gallery entries (individual writable Hanzi characters)
 * mapped with live SRS mastery status ('Baru' | 'Dipelajari' | 'Dikuasai').
 */
export function getUnlockedHanziEntries(
  units: UnitData[],
  srsItems: SrsItem[]
): HanziBankEntry[] {
  const srsById = new Map(srsItems.map((item) => [item.id, item]));
  const srsByChar = new Map<string, SrsItem>();
  for (const item of srsItems) {
    for (const ch of extractHanziCharacters(item.hanzi)) {
      if (!srsByChar.has(ch)) {
        srsByChar.set(ch, item);
      }
    }
  }

  const seenChars = new Set<string>();
  const entries: HanziBankEntry[] = [];

  for (const unit of units) {
    for (const vocab of unit.vocabulary) {
      const chars = extractHanziCharacters(vocab.hanzi);
      for (const ch of chars) {
        if (seenChars.has(ch)) continue;
        seenChars.add(ch);

        const override = vocab.hanzi.length > 1 ? SINGLE_CHAR_METADATA[ch] : undefined;
        const matchedSrs = srsById.get(vocab.id) ?? srsByChar.get(ch);
        const mastery = matchedSrs ? getMasteryLabel(matchedSrs) : 'Baru';

        entries.push({
          character: ch,
          vocabId: vocab.id,
          unitId: unit.unitId,
          unitCode: unit.unitCode,
          sourceWord: vocab.hanzi,
          pinyin: override?.pinyin ?? vocab.pinyin,
          toneLabel: override?.toneLabel ?? vocab.toneLabel,
          meaningId: override?.meaningId ?? vocab.meaningId,
          radical: override?.radical ?? vocab.radical,
          phoneticComponent: override?.phoneticComponent ?? vocab.phoneticComponent,
          mnemonic: vocab.mnemonic,
          strokes: override?.strokes ?? vocab.strokes,
          mastery,
          compounds: getCompoundWordExamples(ch, units),
          exampleSentence: vocab.exampleSentence,
        });
      }
    }
  }

  return entries;
}

/**
 * Map stroke practice accuracy (mistakes vs stroke count) into an SM-2 quality score (1..5).
 */
export function qualityFromStrokePractice(
  totalMistakes: number,
  totalStrokes: number
): SrsQuality {
  const safeMistakes = Math.max(0, totalMistakes);
  const safeStrokes = Math.max(1, totalStrokes);
  if (safeMistakes === 0) return 5;
  if (safeMistakes <= Math.max(1, Math.floor(safeStrokes * 0.35))) return 4;
  if (safeMistakes <= Math.max(2, Math.floor(safeStrokes * 0.75))) return 3;
  return 1;
}

export type ReviewDrillMode = 'flashcard' | 'stroke';
export type ReviewSessionFilter = 'mixed' | 'flashcard' | 'stroke';

export interface CombinedReviewStep {
  stepId: string;
  item: SrsItem;
  mode: ReviewDrillMode;
  practiceChar: string;
}

/**
 * Build a combined rapid-fire SRS review deck alternating Flashcard Recall
 * and Hanzi Stroke Practice for all due items.
 */
export function buildCombinedReviewQueue(
  dueItems: SrsItem[],
  filter: ReviewSessionFilter = 'mixed',
  alternationOffset = 0
): CombinedReviewStep[] {
  return dueItems.map((item, idx) => {
    const mode: ReviewDrillMode =
      filter === 'flashcard'
        ? 'flashcard'
        : filter === 'stroke'
          ? 'stroke'
          : (idx + alternationOffset) % 2 === 1
            ? 'stroke'
            : 'flashcard';

    return {
      stepId: `${item.id}-${mode}-${idx + alternationOffset}`,
      item,
      mode,
      practiceChar: getPrimaryPracticeChar(item.hanzi),
    };
  });
}

/**
 * Convert a HanziBankEntry into a VocabItem-compatible record for SRS enrollment/updates.
 */
export function entryToSrsVocab(entry: HanziBankEntry): VocabItem {
  return {
    id: entry.vocabId,
    hanzi: entry.sourceWord,
    pinyin: entry.pinyin,
    toneNumbers: [],
    toneLabel: entry.toneLabel,
    meaningId: entry.meaningId,
    radical: entry.radical,
    phoneticComponent: entry.phoneticComponent,
    mnemonic: entry.mnemonic,
    strokes: entry.strokes,
    exampleSentence: entry.exampleSentence,
  };
}
