# MASTER BLUEPRINT & 7-PHASE EXECUTION PROMPTS: APLIKASI BELAJAR MANDARIN (ZERO TO HSK 4)

Dokumen ini berisi cetak biru arsitektur produk, skema data standar akademis, referensi silabus terbuka, serta **7 Fase Eksekusi Prompt** yang dirancang khusus untuk diberikan secara bertahap kepada *coding agent* (seperti Google AI Studio, Cursor, Lovable, atau Windsurf).

---

## BAGIAN 1: VISI PRODUK & PILAR UTAMA ARSITEKTUR

1. **Identitas UI/UX & Living Panda Mascot:**
   - Gaya visual *gamified, playful edtech* (terinspirasi Duolingo & HelloChinese), *mobile-first*, warna cerah hangat, sudut membulat (`rounded-2xl` / `rounded-3xl`), dan tombol 3D taktil (`border-b-4 active:border-b-0 active:translate-y-1`).
   - Karakter maskot **Panda yang "hidup" (*living mascot*)**: memiliki animasi *idle breathing*, berkedip berkala, merespons sentuhan dengan balon dialog penyemangat/fakta budaya, serta berganti ekspresi dan aksesoris secara kontekstual (memakai kacamata/headphone saat *Teacher Talk*, memegang kuas kaligrafi saat *Hanzi Bank*, melompat senang saat benar, dan menggaruk kepala saat pengguna salah).
2. **Standar Kurikulum Terstruktur (Zero Beginner → HSK 3–4):**
   - Bebas hak cipta, dibangun di atas dataset *open-source* dan prinsip *Second Language Acquisition* (SLA): *Bottom-Up Phonetics*, *Comprehensible Input (i+1)*, *Scaffolding*, *Spiral Curriculum*, dan *Spaced Repetition System (SM-2)*.
3. **Metodologi Pedagogi 5 Tahap Per Unit:**
   - **Tahap 1:** *Lexical & Phonetic Warm-up* (Kosakata, Nada, Radikal & Mnemonic).
   - **Tahap 2:** *Teacher Talk* (*Audio-Synced Visual Cheat Sheet* bergaya poster komik + *mini-podcast* penjelasan guru dan jebakan kesalahan umum).
   - **Tahap 3:** *Guided Recognition* (Latihan pemahaman pasif: *audio choice*, mencocokkan makna).
   - **Tahap 4:** *Controlled Production* (Latihan aktif: *sentence builder*, *error spotting*, dan latihan goresan Hanzi).
   - **Tahap 5:** *Contextual Video Immersion & Boss Review* (Menonton percakapan nyata ber-checkpoint kuis + ulasan spiral 20% materi unit sebelumnya).
4. **Sistem Penguasaan Hanzi Menyeluruh:**
   - Dekomposisi radikal + komponen fonetik + cerita visual (*mnemonic*) berbasis data *Make Me a Hanzi*.
   - Kanvas latihan urutan goresan interaktif (*Hanzi Writer*).
   - Tab khusus **Hanzi Bank** dan **Review Harian (SRS Deck)**.
   - **Gradual Pinyin Fading**: HSK 1 tampil penuh → HSK 2 ketuk untuk melihat (*tap-to-reveal*) → HSK 3–4 mode Hanzi murni (*Hanzi-only*) secara default.
5. **Imersi & Tutor AI:**
   - *Interactive Story/Video Player* dengan *dual subtitles* yang bisa diklik per kata dan jeda kuis otomatis.
   - **Laoshi AI (*Context-Aware Floating Tutor*)**: Ikon Panda melayang yang otomatis membaca level pengguna, topik tata bahasa aktif, daftar kosakata yang sudah dikuasai, dan detail kesalahan soal terakhir.
6. **Infrastruktur:**
   - **Firebase** (Authentication & Cloud Firestore) untuk sinkronisasi progres, XP, *Hearts*, *Streak*, dan jadwal SRS secara permanen (dengan *fallback* `localStorage` untuk mode *Guest*).
   - **Pre-generated Studio Audio** (menggunakan Gemini TTS / AI Studio untuk kosakata, kalimat contoh, dan *podcast* *Teacher Talk*, dilengkapi *fallback* `Web Speech API` `zh-CN` selama masa pengembangan).

---

## BAGIAN 2: PERSIAPAN BAHAN BAKU SILABUS OPEN-SOURCE (`reference/`)

Sebelum mengeksekusi **Fase 7**, unduh dataset terbuka berikut dan simpan ke folder `reference/` di *workspace* proyek agar agen memiliki patokan baku tanpa halusinasi:

1. **Daftar Kosakata HSK Lengkap (JSON - Lisensi MIT):**
   - Repositori: `drkameleon/complete-hsk-vocabulary` (GitHub)
   - Kegunaan: Sumber kosakata HSK 2.0 & 3.0 lengkap dengan Hanzi, Pinyin, nomor nada, kelas kata, dan radikal.
2. **Daftar Poin Tata Bahasa Resmi HSK (JSON/TXT):**
   - Repositori: `krmanik/HSK-3.0` (GitHub — folder *HSK Grammar*)
   - Kegunaan: Daftar resmi poin tata bahasa wajib dari HSK 1 hingga HSK 4+.
3. **Panduan Urutan Kesulitan Tata Bahasa (CEFR A1–B2):**
   - Referensi: *Chinese Grammar Wiki — Grammar points by level* (AllSet Learning)
   - Kegunaan: Acuan urutan pengajaran poin tata bahasa dari level pemula hingga menengah-atas.
4. **Data Urutan Goresan & Dekomposisi Hanzi (Lisensi Arphic/LGPL):**
   - Repositori: `skishore/makemeahanzi` (GitHub) & pustaka frontend `hanzi-writer`
   - Kegunaan: Data SVG goresan, radikal pembentuk karakter, dan validasi tulisan tangan pengguna.

---

## BAGIAN 3: KONTRAK SKEMA DATA JSON (`UnitSchema`)

Gunakan struktur JSON ini sebagai kontrak baku agar setiap unit yang dihasilkan agen memiliki kedalaman materi setara kursus intensif berbayar:

```json
{
  "unitId": "HSK1-U02",
  "level": "HSK 1",
  "title": "Bertanya Tanpa Panik: Kalimat Tanya Dasar",
  "learningPathNodes": [
    {
      "nodeId": "HSK1-U02-N01",
      "stage": "1_lexical_warmup",
      "title": "Kosakata & Radikal Inti",
      "vocabulary": [
        {
          "id": "vocab_ma",
          "hanzi": "吗",
          "pinyin": "ma",
          "toneNumbers": [0],
          "meaningId": "partikel tanya (apakah)",
          "radical": "口 (mulut)",
          "phoneticComponent": "马 (mǎ - kuda)",
          "mnemonic": "Terdiri dari radikal mulut (口) di kiri dan kuda (马) di kanan. Bayangkan mulut seseorang yang bertanya sambil terkejut melihat kuda.",
          "audioUrl": "/audio/vocab/ma.mp3",
          "exampleSentence": {
            "hanzi": "你好吗？",
            "pinyin": "Nǐ hǎo ma?",
            "meaningId": "Apa kabarmu?",
            "audioUrl": "/audio/sentences/nihaoma.mp3"
          }
        }
      ]
    },
    {
      "nodeId": "HSK1-U02-N02",
      "stage": "2_teacher_talk",
      "title": "No Inversion, No Stress: Kalimat Tanya dengan 吗",
      "podcastAudioUrl": "/audio/teachertalk/hsk1_u02.mp3",
      "podcastScript": "Halo semuanya! Selamat datang di sesi Teacher Talk bersama Laoshi Panda...",
      "durationSeconds": 240,
      "visualPosterBlocks": [
        {
          "type": "hook_header",
          "headline": "Tanpa Pembalikan Kata: Bertanya dalam Bahasa Mandarin",
          "subheadline": "Lupakan aturan rumit bahasa Inggris (Do you / Are you)."
        },
        {
          "type": "formula_box",
          "formula": "Kalimat Pernyataan + 吗 (ma) + ?",
          "explanation": "Urutan kata tidak berubah sama sekali. Cukup tempelkan 吗 di ujung kalimat berita."
        },
        {
          "type": "comic_dialogue",
          "scenario": "Memastikan nama seseorang",
          "lines": [
            { "speaker": "A", "hanzi": "你叫Chris。", "pinyin": "Nǐ jiào Chris.", "meaningId": "Namamu Chris." },
            { "speaker": "B", "hanzi": "你叫Chris吗？", "pinyin": "Nǐ jiào Chris ma?", "meaningId": "Apakah namamu Chris?" }
          ]
        },
        {
          "type": "common_pitfall",
          "warningTitle": "Jebakan Kesalahan Umum!",
          "wrongExample": "你是谁吗？(Nǐ shì shéi ma?)",
          "correction": "JANGAN gabungkan '吗' dengan kata tanya lain seperti 什么 (apa) atau 谁 (siapa)!"
        }
      ]
    },
    {
      "nodeId": "HSK1-U02-N03",
      "stage": "3_guided_recognition",
      "exercises": [
        {
          "type": "audio_choice",
          "prompt": "Dengarkan audio dan pilih arti yang tepat",
          "audioUrl": "/audio/ex/ex_01.mp3",
          "options": ["Apa kabarmu?", "Siapa namamu?", "Kamu orang mana?"],
          "correctIndex": 0,
          "mascotHint": "Perhatikan nada netral 'ma' di akhir kalimat!"
        }
      ]
    },
    {
      "nodeId": "HSK1-U02-N04",
      "stage": "4_controlled_production",
      "exercises": [
        {
          "type": "sentence_builder",
          "prompt": "Susun menjadi: 'Apakah dia guru?'",
          "wordBank": ["他", "是", "老师", "吗", "？"],
          "correctOrder": ["他", "是", "老师", "吗", "？"]
        },
        {
          "type": "hanzi_stroke_practice",
          "targetHanzi": "吗",
          "instruction": "Tulis karakter 'ma' sesuai urutan goresan yang benar."
        },
        {
          "type": "error_spotting",
          "prompt": "Perbaiki kesalahan pada kalimat ini: '你叫什么名字吗？'",
          "explanation": "Karena sudah ada kata tanya 什么 (apa), partikel 吗 harus dihapus."
        }
      ]
    },
    {
      "nodeId": "HSK1-U02-N05",
      "stage": "5_video_immersion_boss",
      "videoUrl": "/videos/hsk1_u02_cafe.mp4",
      "subtitles": [
        { "start": 0.0, "end": 2.5, "hanzi": "你好，请问你是王老师吗？", "pinyin": "Nǐ hǎo, qǐngwèn nǐ shì Wáng lǎoshī ma?", "meaningId": "Halo, permisi apakah Anda Guru Wang?" }
      ],
      "checkpoints": [
        {
          "pauseAtSeconds": 3.0,
          "question": "Apa yang sedang dipastikan oleh pembicara pertama?",
          "options": ["Menanyakan apakah lawan bicaranya adalah Guru Wang", "Memesan kopi panas"],
          "correctIndex": 0
        }
      ],
      "spiralReviewMixRatio": 0.2
    }
  ]
}
```

---

## BAGIAN 4: RANGKAIAN 7 FASE EKSEKUSI PROMPT UNTUK AGEN

**Aturan Eksekusi:** Salin dan jalankan **satu fase demi satu fase**. Pastikan aplikasi berjalan bersih tanpa *error* sebelum melanjutkan ke fase berikutnya.

---

### FASE 1: Fondasi UI, Sistem Desain Playful & *Living Panda Mascot*

```markdown
Bertindaklah sebagai Senior Frontend Engineer & UI/UX Designer spesialis EdTech. Buat kerangka awal aplikasi belajar bahasa Mandarin berbasis web (mobile-first) dengan gaya visual gamified, playful edtech (seperti Duolingo & HelloChinese), dan mascot-driven.

1. **Tech Stack:** React (TypeScript), Tailwind CSS, Framer Motion, dan Lucide React.
2. **Design System:** Gunakan palet warna cerah hangat (hijau bambu, krem hangat, kuning madu, merah koral untuk aksen), sudut elemen membulat (`rounded-2xl` / `rounded-3xl`), dan tombol 3D taktil (`border-b-4 active:border-b-0 active:translate-y-1`).
3. **Komponen Living Panda Mascot (`<PandaMascot />`):**
   - Buat komponen SVG vektor karakter Panda yang ekspresif dan terasa "hidup" menggunakan Framer Motion.
   - Wajib memiliki animasi idle otomatis (bernapas halus & berkedip setiap beberapa detik).
   - Wajib memiliki 6 state ekspresi: `idle`, `happy` (lompat senang), `sad` (telinga turun/garuk kepala), `teacher` (memakai kacamata bulat & headphone untuk sesi Teacher Talk), `artist` (memegang kuas kaligrafi untuk sesi Hanzi), dan `thinking`.
   - Jika diklik/diketuk oleh pengguna, Panda merespons dengan animasi membal (bounce) dan menampilkan balon dialog sapaan Mandarin atau fakta budaya singkat secara acak.
4. **Struktur Navigasi:** Buat kerangka 4 tab bawah (**Belajar / Learning Path**, **Review Harian**, **Hanzi Bank**, **Profil**) + Top Bar (Hearts, XP, Streak) + Tombol Melayang Panda di pojok kanan bawah. Isi halaman dengan komponen placeholder bersih terlebih dahulu.
```

---

### FASE 2: Arsitektur Data, Firebase & Mesin *Spaced Repetition* (SRS)

```markdown
Sekarang bangun lapisan manajemen data, autentikasi, dan algoritma belajar di atas proyek yang sudah ada:

1. **Integrasi Firebase:** Siapkan konfigurasi Firebase Auth (Google Sign-In & Email) dan Cloud Firestore untuk menyimpan data user (`xp`, `hearts`, `streak`, `lastActiveDate`, `completedNodes`, `pinyinMode`, dan koleksi `srsItems`).
2. **Mode Guest / Offline Fallback:** Jika variabel `.env` Firebase belum diisi, aplikasi harus otomatis berjalan mulus menggunakan `localStorage` tanpa error.
3. **Algoritma Spaced Repetition (SM-2):** Buat utility `srsEngine.ts` yang menghitung `interval`, `repetition`, `easeFactor`, dan `nextReviewDate` setiap kali pengguna menjawab soal kosakata atau Hanzi.
4. **Sistem Gradual Pinyin Fading:** Buat komponen `<MandarinText hanzi="..." pinyin="..." />` yang otomatis menyesuaikan tampilan Pinyin berdasarkan pengaturan user atau level HSK (`always_show`, `tap_to_reveal`, atau `hanzi_only`).
```

---

### FASE 3: Mesin Pelajaran (*Lesson Engine*) & Fitur *Teacher Talk*

```markdown
Bangun komponen mesin pelajaran (`<UnitPlayer />`) yang merender 5 tahap pembelajaran secara berurutan di dalam setiap Unit:

1. **Tahap 1 - Lexical & Radical Warm-up:** Kartu kosakata interaktif yang menampilkan Hanzi besar, Pinyin, arti, pemecahan **Radikal + Komponen Fonetik**, dan **Jembatan Keledai Visual (Mnemonic)**. Sediakan pemutar audio (memanggil file `audioUrl` jika ada, atau fallback otomatis ke `window.speechSynthesis` bahasa `zh-CN`).
2. **Tahap 2 - Teacher Talk (`<TeacherTalkView />`):**
   - Desain tampilan menyerupai poster infografis komik editorial berwarna krem/pastel hangat (seperti fitur Teacher Talk di HelloChinese).
   - Render blok konten terstruktur: `hook_header` (judul menarik), `formula_box` (kotak rumus berbingkai putus-putus), `comic_dialogue` (gelembung percakapan dua karakter dengan avatar kecil), dan kartu peringatan `common_pitfall` (jebakan kesalahan umum).
   - Pasang pemutar audio bergaya podcast di bagian bawah layar (Play/Pause, mundur 15 detik, maju 15 detik, pengatur kecepatan `1.0x / 1.25x / 1.5x`, dan progress bar). `<PandaMascot />` tampil dalam mode `teacher` di bagian atas.
3. **Tahap 3 & 4 - Guided Recognition & Controlled Production:**
   - Buat komponen kuis interaktif dengan progress bar di atas, XP counter, pengurangan Hearts jika salah, serta reaksi langsung dari `<PandaMascot />`.
   - Tipe soal wajib: `audio_choice` (tebak arti dari suara), `sentence_builder` (menyusun blok kata acak), dan `error_spotting` (memilih/memperbaiki bagian kalimat yang salah tata bahasa).
```

---

### FASE 4: Sistem Penguasaan Hanzi (*Hanzi Writer* & *Hanzi Bank*)

```markdown
Integrasikan pustaka `hanzi-writer` untuk membangun pengalaman belajar menulis Hanzi yang mendalam:

1. **Komponen `<StrokeOrderCanvas />`:**
   - Dapat dipakai di dalam latihan kuis (Tahap 4) maupun di tab Hanzi Bank.
   - Memiliki 2 mode: **Mode Demo** (animasi urutan goresan otomatis dengan highlight radikal) dan **Mode Latihan Menulis** (pengguna menggambar goresan dengan jari/mouse; sistem memvalidasi arah dan urutan goresan serta memberi feedback real-time).
2. **Halaman Tab `Hanzi Bank`:**
   - Menampilkan grid semua karakter Hanzi dari unit yang sudah terbuka, lengkap dengan indikator tingkat penguasaan (Baru, Dipelajari, Dikuasai).
   - Ketika sebuah karakter diklik, buka modal detail berisi: animasi urutan goresan, pemecahan radikal, cerita *mnemonic*, dan daftar kata majemuk yang menggunakan karakter tersebut.
3. **Halaman Tab `Review Harian (SRS Deck)`:**
   - Mengambil semua item dari `srsEngine` yang sudah jatuh tempo (`nextReviewDate <= now`) dan menyajikannya dalam sesi latihan kilat gabungan (tebak arti + latihan menulis goresan).
```

---

### FASE 5: *Video Conversation Immersion* (Penutup Unit)

```markdown
Bangun komponen `<VideoImmersionPlayer />` sebagai tahap penutup (Tahap 5 / Boss Level) pada setiap Unit:

1. **Pemutar Video Interaktif:** Memutar video percakapan pendek (`videoUrl`) dengan kontrol takarir dinamis (bisa toggle Hanzi, Pinyin, dan Terjemahan Indonesia).
2. **Interactive Checkpoints:** Pada detik tertentu (`pauseAtSeconds`), video otomatis berhenti sementara dan memunculkan kartu pertanyaan pemahaman yang dijaga oleh `<PandaMascot />`. Video baru berlanjut setelah pengguna menjawab.
3. **Clickable Transcript:** Di bawah video, tampilkan transkrip dialog yang tersinkronisasi dengan waktu pemutaran; setiap kata Hanzi bisa diklik untuk melihat definisi singkatnya.
4. **Mode Fallback Visual Novel:** Jika `videoUrl` masih kosong/placeholder, tampilkan panggung ilustrasi percakapan antara dua karakter (salah satunya Panda Mascot) yang bergantian berbicara memutar audio dialog agar fitur tetap bisa diuji sepenuhnya.
```

---

### FASE 6: *Laoshi AI* (*Context-Aware Floating Tutor*)

```markdown
Hubungkan tombol melayang Panda Mascot di pojok layar dengan panel obrolan **Laoshi AI** menggunakan Gemini API:

1. **Global `LearningContext`:** Buat context yang melacak secara real-time: `currentLevel`, `currentUnitTitle`, `activeGrammarFormula`, `masteredVocabulary` (daftar kosakata yang sudah dipelajari), dan `lastExerciseAttempt` (soal terakhir, jawaban user, kunci jawaban, dan status `isCorrect`).
2. **Context Injection:** Setiap kali pengguna membuka panel chat atau mengirim pertanyaan, sisipkan objek `LearningContext` ke dalam `systemInstruction` API.
   - Instruksikan AI berperan sebagai "Laoshi Panda" yang ramah, suportif, dan menjelaskan dengan bahasa Indonesia yang santai namun akurat.
   - Wajibkan AI untuk **hanya menggunakan kosakata Mandarin dari daftar `masteredVocabulary`** saat memberi contoh tambahan agar pengguna tidak kebingungan dengan huruf asing.
   - Jika `lastExerciseAttempt.isCorrect === false`, Laoshi AI langsung menyapa dan membedah kesalahan soal terakhir pengguna secara otomatis.
3. **Quick Action Chips:** Tambahkan tombol pintasan di atas kolom ketik: *"Kenapa jawabanku salah?"*, *"Bedanya dengan bahasa Indonesia apa?"*, dan *"Buatkan 2 contoh kalimat baru"*.
```

---

### FASE 7: Perancangan Kurikulum Mendalam (Zero Beginner → HSK 4)

```markdown
Bertindaklah sebagai Kepala Kurikulum Bahasa Mandarin & Ahli Linguistik Pemerolehan Bahasa Kedua (SLA). Tugasmu BUKAN menulis kode UI, melainkan menyusun dataset kurikulum yang sangat mendalam, terstruktur, dan komprehensif dari **Zero Beginner hingga HSK 4** di folder `src/data/curriculum/`.

Gunakan file silabus di folder `reference/` (`complete-hsk-vocabulary` dan `HSK-3.0 Grammar`) sebagai acuan baku urutan kosakata dan poin tata bahasa. Dilarang menyalin contoh kalimat dari buku berhak cipta; tulis semua dialog dan penjelasan secara orisinal.

### Langkah 7A: Buat Master Peta Jalan (`src/data/curriculum/roadmap.json`)
Petakan seluruh perjalanan belajar menjadi unit-unit berurutan dengan prinsip *Comprehensible Input (i+1)* dan *Spiral Curriculum*:
- **Modul 0 (Fondasi Mutlak - 4 Unit):** Sistem Pinyin (inisial & final yang sering tertukar seperti zh/ch/sh vs z/c/s, j/q/x), 4 Nada + Nada Netral, aturan perubahan nada (*Tone Sandhi* untuk 不 dan 一), serta 24 Radikal Hanzi paling fundamental.
- **Level HSK 1 (10 Unit):** ~150–300 kosakata inti dan ~40 poin tata bahasa dasar (SVO, kata tanya 吗/什么/谁/哪儿, angka, waktu, kepemilikan 的, lokasi 在).
- **Level HSK 2 (12 Unit):** ~300–500 kosakata dan ~50 poin tata bahasa (perbandingan 比, aksi sedang berlangsung 正在, penanda lampau 了, pelengkap arah, durasi).
- **Level HSK 3 (15 Unit):** ~600–1.000 kosakata dan ~60 poin tata bahasa (kalimat majemuk 因为...所以, 虽然...但是, struktur 把 dasar, pelengkap hasil/potensi, perubahan keadaan 越来越).
- **Level HSK 4 (18 Unit):** ~1.200+ kosakata dan ~80 poin tata bahasa (kalimat pasif 被, idiom 4 karakter/Chengyu dasar, penghubung wacana formal, nuansa modalitas).

### Langkah 7B: Ekspansi Konten Mendalam (Kerjakan Per 2 Unit Sekaligus)
Sekarang, generate file JSON lengkap untuk **Modul 0 (Unit 1 & Unit 2)** terlebih dahulu. Setiap file unit wajib memenuhi standar kualitas kursus intensif berbayar:
1. **Radical & Mnemonic Breakdown:** Setiap huruf Hanzi baru wajib dipecah komponen radikal + fonetiknya beserta cerita visual (*mnemonic*) yang mudah diingat penutur bahasa Indonesia.
2. **Naskah Teacher Talk Lengkap:** Tulis konten poster visual (`hook_header`, `formula_box`, `comic_dialogue`, `common_pitfall` khusus kesalahan orang Indonesia) beserta field `podcastScript` (naskah narasi santai 300–450 kata untuk dibacakan oleh TTS).
3. **Variasi Soal Berbobot (Minimal 15 Soal per Unit):** Hindari soal terjemahan kata per kata yang dangkal. Gunakan kombinasi `audio_choice`, `sentence_builder`, `error_spotting`, dan `hanzi_stroke_practice`. Pastikan 20% soal di tahap akhir mengulang kosakata dari unit sebelumnya.
4. **Naskah Video Conversation:** Sertakan dialog situasional nyata (6–8 baris percakapan natural) beserta 2 *checkpoint* pertanyaan pemahaman.
```

---

## BAGIAN 5: PANDUAN LOOPING KONTEN & PRODUKSI ASET

1. **Looping Konten Kurikulum (Fase 7B):**
   Setelah agen selesai membuat `Modul 0 Unit 1 & 2`, lanjutkan dengan perintah singkat per batch:
   > *"Lanjutkan Langkah 7B dengan standar kedalaman yang sama untuk Modul 0 Unit 3 & 4."*
   Ulangi pola ini secara bertahap (2 unit per giliran) hingga level HSK 4 selesai tanpa pernah terpotong batas token.
2. **Produksi Audio Studio (*Pre-Generated*):**
   Gunakan skrip otomatisasi dengan **Gemini TTS / Google AI Studio** untuk men-generate file MP3 dari seluruh teks kosakata, contoh kalimat, dan `podcastScript` *Teacher Talk* yang ada di JSON, lalu simpan sesuai path `audioUrl`.
3. **Produksi Video Akhir Unit:**
   Buat video percakapan pendek (30–60 detik) sesuai naskah di bagian `stage: "5_video_immersion_boss"`, unggah ke Firebase Storage, dan tempelkan URL-nya ke JSON unit terkait.
