import {
  HanziPreviewItem,
  LearningNodePreview,
  MascotGreeting,
  MoodDescriptor,
} from '../types/app';

export const MANDARIN_GREETINGS: MascotGreeting[] = [
  {
    id: 'nihao',
    hanzi: '你好！',
    pinyin: 'Nǐ hǎo!',
    meaningId: 'Halo! Senang bertemu denganmu!',
    culturalNote: 'Dua nada ketiga berurutan dibaca seperti nada kedua + ketiga (Ní hǎo).',
  },
  {
    id: 'jiayou',
    hanzi: '加油！',
    pinyin: 'Jiāyóu!',
    meaningId: 'Semangat! Kamu pasti bisa!',
    culturalNote: 'Secara harfiah berarti "tambah minyak", ungkapan penyemangat paling populer.',
  },
  {
    id: 'taibangle',
    hanzi: '太棒了！',
    pinyin: 'Tài bàng le!',
    meaningId: 'Keren sekali! Teruskan progresmu!',
    culturalNote: 'Sering dipakai untuk memuji pencapaian besar maupun kecil.',
  },
  {
    id: 'manmanlai',
    hanzi: '慢慢来！',
    pinyin: 'Màn màn lái!',
    meaningId: 'Pelan-pelan saja, tidak perlu buru-buru.',
    culturalNote: 'Belajar nada & Hanzi jauh lebih efektif lewat latihan singkat rutin tiap hari.',
  },
  {
    id: 'nihaoma',
    hanzi: '你好吗？',
    pinyin: 'Nǐ hǎo ma?',
    meaningId: 'Apa kabarmu hari ini?',
    culturalNote: 'Cukup tambahkan partikel 吗 (ma) di ujung pernyataan untuk bertanya.',
  },
  {
    id: 'xiexie',
    hanzi: '谢谢你！',
    pinyin: 'Xièxie nǐ!',
    meaningId: 'Terima kasih sudah menyapaku!',
    culturalNote: 'Suku kata kedua pada 谢谢 diucapkan ringan dengan nada netral.',
  },
  {
    id: 'womenkaishiba',
    hanzi: '我们开始吧！',
    pinyin: 'Wǒmen kāishǐ ba!',
    meaningId: 'Yuk, kita mulai belajar bersama!',
    culturalNote: 'Partikel 吧 (ba) di akhir kalimat memberi kesan ajakan yang hangat dan santai.',
  },
  {
    id: 'henhao',
    hanzi: '很好！',
    pinyin: 'Hěn hǎo!',
    meaningId: 'Bagus sekali! Tetap jaga streak-mu!',
    culturalNote: 'Karakter 好 gabungan dari 女 (ibu) dan 子 (anak) — simbol kebahagiaan.',
  },
];

export const MOOD_DESCRIPTORS: MoodDescriptor[] = [
  {
    mood: 'idle',
    label: 'Santai',
    contextLabel: 'Idle',
    description: 'Bernapas halus & berkedip alami saat menemani beranda belajar.',
    sampleSpeech: {
      id: 'mood-idle',
      hanzi: '你好！我是包老师。',
      pinyin: 'Nǐ hǎo! Wǒ shì Bāo Lǎoshī.',
      meaningId: 'Halo! Aku Bao Laoshi. Ketuk aku kapan saja untuk sapaan baru!',
    },
  },
  {
    mood: 'happy',
    label: 'Senang',
    contextLabel: 'Happy',
    description: 'Melompat penuh semangat saat jawabanmu benar atau naik level.',
    sampleSpeech: {
      id: 'mood-happy',
      hanzi: '太棒了！答对了！',
      pinyin: 'Tài bàng le! Dá duì le!',
      meaningId: 'Hebat sekali! Jawabanmu tepat sasaran!',
    },
  },
  {
    mood: 'sad',
    label: 'Menyemangati',
    contextLabel: 'Sad',
    description: 'Telinga turun & menggaruk kepala saat ada jawaban yang keliru.',
    sampleSpeech: {
      id: 'mood-sad',
      hanzi: '没关系，再试一次！',
      pinyin: 'Méi guānxi, zài shì yí cì!',
      meaningId: 'Tidak apa-apa, yuk coba sekali lagi pelan-pelan!',
    },
  },
  {
    mood: 'teacher',
    label: 'Teacher Talk',
    contextLabel: 'Teacher',
    description: 'Memakai kacamata bulat & headphone untuk sesi mini-podcast tata bahasa.',
    sampleSpeech: {
      id: 'mood-teacher',
      hanzi: '听包老师讲语法！',
      pinyin: 'Tīng Bāo Lǎoshī jiǎng yǔfǎ!',
      meaningId: 'Dengarkan tips tata bahasa & jebakan umum di sesi Teacher Talk!',
    },
  },
  {
    mood: 'artist',
    label: 'Kaligrafi',
    contextLabel: 'Artist',
    description: 'Memegang kuas bambu untuk memandu urutan goresan di Hanzi Bank.',
    sampleSpeech: {
      id: 'mood-artist',
      hanzi: '一笔一画写汉字！',
      pinyin: 'Yì bǐ yí huà xiě Hànzì!',
      meaningId: 'Mari menulis Hanzi satu goresan demi satu goresan dengan rapi!',
    },
  },
  {
    mood: 'thinking',
    label: 'Berpikir',
    contextLabel: 'Thinking',
    description: 'Merenung santai saat menyiapkan ulasan SRS atau menjawab pertanyaanmu.',
    sampleSpeech: {
      id: 'mood-thinking',
      hanzi: '让我想一想…',
      pinyin: 'Ràng wǒ xiǎng yi xiǎng…',
      meaningId: 'Hmm, mari kita pikirkan pola nadanya bersama-sama…',
    },
  },
];

export const LEARNING_PATH_PREVIEW: LearningNodePreview[] = [
  {
    id: 'm0-u01',
    unitCode: 'Modul 0 · Unit 1',
    title: '4 Nada & Fondasi Pinyin',
    subtitle: 'Kenali tinggi-rendah nada agar makna tidak tertukar',
    stageCount: 5,
    status: 'active',
    recommendedMood: 'teacher',
    stages: [
      '1. Kosakata & Pemecahan Radikal',
      '2. Teacher Talk (Poster + Mini-Podcast)',
      '3. Guided Recognition (Audio & Makna)',
      '4. Controlled Production & Goresan Hanzi',
      '5. Video Conversation Immersion & Boss Review',
    ],
  },
  {
    id: 'm0-u02',
    unitCode: 'Modul 0 · Unit 2',
    title: 'Inisial Mirip & Tone Sandhi',
    subtitle: 'Membedakan zh/ch/sh vs z/c/s serta perubahan nada 不 & 一',
    stageCount: 5,
    status: 'locked',
    recommendedMood: 'thinking',
    stages: [
      '1. Pasangan Bunyi Kontras',
      '2. Teacher Talk: Rahasia Tone Sandhi',
      '3. Latihan Dengar Pembeda Bunyi',
      '4. Susun Suku Kata & Radikal Inti',
      '5. Tantangan Dialog Sapaan Pertama',
    ],
  },
  {
    id: 'hsk1-u01',
    unitCode: 'HSK 1 · Unit 1',
    title: 'Bertanya Tanpa Panik dengan 吗',
    subtitle: 'Menyusun kalimat tanya Mandarin tanpa membalik urutan kata',
    stageCount: 5,
    status: 'locked',
    recommendedMood: 'happy',
    stages: [
      '1. Kosakata Inti: 吗, 好, 是, 老师',
      '2. Teacher Talk: No Inversion, No Stress',
      '3. Tebak Audio Kalimat Tanya',
      '4. Rakit Kalimat, Error Spotting & Tulis 吗',
      '5. Percakapan Kafe & Review Spiral',
    ],
  },
];

export const HANZI_BANK_PREVIEW: HanziPreviewItem[] = [
  {
    hanzi: '好',
    pinyin: 'hǎo',
    toneLabel: 'Nada 3',
    meaningId: 'baik, bagus',
    radical: '女 (perempuan / ibu)',
    phoneticComponent: '子 (anak)',
    mnemonic:
      'Gabungan ibu (女) di kiri dan anak (子) di kanan—simbol keluarga yang hangat dan baik.',
    strokes: 6,
    mastery: 'Dikuasai',
  },
  {
    hanzi: '吗',
    pinyin: 'ma',
    toneLabel: 'Nada Netral',
    meaningId: 'partikel tanya (apakah)',
    radical: '口 (mulut)',
    phoneticComponent: '马 (mǎ — kuda)',
    mnemonic:
      'Mulut (口) yang bertanya sambil heran melihat seekor kuda (马) lewat di depan rumah.',
    strokes: 6,
    mastery: 'Dipelajari',
  },
  {
    hanzi: '口',
    pinyin: 'kǒu',
    toneLabel: 'Nada 3',
    meaningId: 'mulut, pintu masuk',
    radical: '口 (radikal dasar)',
    phoneticComponent: 'Piktograf murni',
    mnemonic: 'Bentuk kotak terbuka menyerupai mulut yang sedang mengucapkan huruf O.',
    strokes: 3,
    mastery: 'Dikuasai',
  },
  {
    hanzi: '马',
    pinyin: 'mǎ',
    toneLabel: 'Nada 3',
    meaningId: 'kuda',
    radical: '马 (radikal dasar)',
    phoneticComponent: 'Piktograf murni',
    mnemonic:
      'Siluet kepala, surai, dan punggung kuda yang melengkung dengan satu garis kaki di bawah.',
    strokes: 3,
    mastery: 'Baru',
  },
];

export const LAOSHI_PREVIEW_QA = [
  {
    id: 'qa-tones',
    prompt: 'Kenapa nada Mandarin penting banget?',
    answer:
      'Karena satu suku kata bisa punya arti berbeda! Misalnya mā (妈) berarti ibu, sedangkan mǎ (马) berarti kuda. Di Fase 3 kita akan melatih telinga dengan audio jernih!',
  },
  {
    id: 'qa-ma',
    prompt: 'Cara pakai partikel 吗 (ma)?',
    answer:
      'Gampang banget! Ambil kalimat pernyataan biasa, lalu tempel 吗 di ujungnya. Contoh: 你是老师 (Kamu guru) → 你是老师吗？(Apakah kamu guru?). Tanpa dibalik sama sekali!',
  },
  {
    id: 'qa-phase',
    prompt: 'Kapan Laoshi AI bisa chat langsung?',
    answer:
      'Saat ini kita berada di Fase 1 (Fondasi UI & Bao Laoshi). Fitur obrolan kontekstual Laoshi AI berbasis Gemini akan diaktifkan penuh di Fase 6!',
  },
];
