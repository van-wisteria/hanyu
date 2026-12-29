# Spesifikasi Data Kurikulum Hanyu (Pre-A1 → CEFR B2 / HSK 3.0 Level 1–4)

Dokumen ini menjadi panduan teknis dan pedagogis untuk fondasi data kurikulum v2 yang sudah terpasang di proyek.

## 1. Standar & Cakupan Resmi (GF0025-2021 × CEFR)

| Level | CEFR | Unit | Checkpoint | Suku Kata (Baru/Kum.) | Hanzi Baca | Hanzi Tulis | Kosakata (Baru/Kum.) | Tata Bahasa (Baru/Kum.) |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Modul 0 (`M0`) | Pre-A1 | 6 | 2 | Fondasi fonologi | 24 radikal | 24 inti | 60 *(bridge)* | 12 *(fondasi)* |
| HSK 3.0 Level 1 (`HSK3-L1`) | A1 | 20 | 5 | 269 / 269 | 300 / 300 | 100 / 100 | 500 / 500 | 48 / 48 |
| HSK 3.0 Level 2 (`HSK3-L2`) | A2 | 30 | 5 | 199 / 468 | 300 / 600 | 100 / 200 | 772 / 1.272 | 81 / 129 |
| HSK 3.0 Level 3 (`HSK3-L3`) | B1 | 36 | 6 | 140 / 608 | 300 / 900 | 100 / 300 | 973 / 2.245 | 81 / 210 |
| HSK 3.0 Level 4 (`HSK3-L4`) | B2 | 40 | 8 | 116 / 724 | 300 / 1.200 | 100 / 400 | 1.000 / 3.245 | 76 / 286 |
| **Total** | **Pre-A1 → B2** | **132** | **26** | **724** | **1.200** | **400** | **3.245** *(+60)* | **286** *(+12)* |

Total node peta belajar: **158 node** (132 unit + 26 pos evaluasi).

## 2. Proporsi Keterampilan & Kepadatan Unit

- **Rasio Keterampilan Wajib:** `50%` Bicara & Dengar (`listening_speaking`), `30%` Hanzi (`hanzi`), `20%` Tata Bahasa (`grammar`).
- **Kepadatan Level 1–4:** `20–30` kosakata baru & `15–20` soal per unit, dibagi ke dalam **5 sesi mikro** (`vocab_a`, `vocab_b`, `teacher_talk`, `integrated_practice`, `immersion_roleplay`).
- **Rasio Spiral Review:** Minimal `20%` soal merujuk unit sebelumnya (`isSpiralReview: true` + `sourceUnitId`).
- **Dual-Track Hanzi:** Setiap kosakata & karakter wajib berlabel `read_only` (1.200 baca) atau `read_and_write` (400 tulis aktif).

## 3. Aset Struktur Data yang Sudah Terpasang

- **Tipe Data v2 (`src/types/curriculum.ts`):** Kompatibel mundur penuh dengan unit contoh lama (`src/types/app.ts` tidak dirusak). Mencakup `CurriculumRoadmap`, `GrammarMatrixFile`, `FoundationReferenceData`, `UnitDataV2`, `QuizExerciseV2` (termasuk `minimal_pair_tone`, `shadowing_drill`, `conversational_turn`, `radical_match`), `RoleplayScenarioData`, `CheckpointAssessmentData`, `UnitProgressRecord`, dan `SrsItemV2`.
- **Master Roadmap (`src/data/curriculum/roadmap.json`):** 5 level, 26 blok tematik, 132 unit unik, 26 pos evaluasi, lengkap dengan `canDoObjectives`, `prerequisiteUnitIds`, `spiralSourceUnitIds`, kuota resmi, dan pemetaan ID tata bahasa.
- **Matriks Tata Bahasa (`src/data/curriculum/grammarMatrix.json`):** 12 topik fondasi (`G0-01..G0-12`) + 286 poin tata bahasa resmi (`G1-01..G4-76`) beserta catatan interferensi khas penutur Indonesia (`idContrastNote`).
- **Data Fondasi Modul 0 (`src/data/curriculum/foundationM0.json`):** 8 goresan dasar, 7 aturan urutan tulis, 24 radikal paling produktif, dan 6 kelompok kontras fonetik untuk penutur Indonesia.
- **Accessor & Smart Context Selector (`src/data/curriculum/index.ts`):** Menyediakan helper lookup ringan serta `selectSmartLaoshiVocab` (dibatasi `<= 60` item: unit aktif + kata SRS terlemah + unit terbaru).
- **Validator Otomatis (`src/utils/curriculumValidator.ts`):** Memeriksa duplikasi ID, DAG tanpa siklus, validitas prasyarat & spiral, kuota resmi GF0025-2021, serta keseimbangan 50/30/20 pada unit v2.

## 4. Rencana Migrasi Persistensi Firestore (Tahap Implementasi UI Berikutnya)

Batas array `completedNodes` saat ini pada `firebase-blueprint.json` adalah **100 item**, sehingga akan penuh sebelum pelajar menamatkan 158 node. Pada tahap integrasi UI multi-level berikutnya:

1. Tambahkan sub-koleksi `/users/{userId}/unitProgress/{unitId}` sesuai skema `UnitProgressRecord` (`status`, `completedSessionIds`, `bestAccuracy`, `canDoPassed`, `skillScores`, `lastStudiedAt`, `completedAt`).
2. Simpan ringkasan agregat ringan di profil utama (`completedUnitsCount`, `currentLevelId`, `currentUnitId`) untuk hemat kuota baca/tulis.
3. Perluas `SrsItem` dengan field opsional `cardType` (`vocab | hanzi_read | hanzi_write | phrase`), `hsk3Band`, dan `lapsesCount`.
4. Jalankan lint aturan keamanan (`@firebase/eslint-plugin-security-rules`) serta deploy ulang `firestore.rules` sebelum diaktifkan.

## 5. Konvensi Penyimpanan Konten Unit (Lazy Loading)

Saat mulai memproduksi isi unit mendalam per batch (2 unit per giliran):
- Simpan setiap paket unit terpisah agar bundle awal browser tetap ringan (lazy import berdasarkan `unitId`).
- Setelah setiap batch dibuat, jalankan `validateUnitContentV2` terhadap unit baru dan perbarui status `contentStatus` pada `roadmap.json` dari `planned` menjadi `published`.
