import React, { useState } from 'react';
import {
  Cloud,
  Flame,
  HardDrive,
  Heart,
  LogIn,
  LogOut,
  Mail,
  Zap,
} from 'lucide-react';
import { useUserData } from '../../context/UserDataContext';
import { PandaMood, PinyinMode } from '../../types/app';
import { MoodDemoBar } from '../mascot/MoodDemoBar';
import { PandaMiniAvatar } from '../mascot/PandaMascot';
import { MandarinText } from '../ui/MandarinText';
import { TactileButton } from '../ui/TactileButton';

interface ProfileTabProps {
  mood: PandaMood;
  onChangeMood: (mood: PandaMood) => void;
}

const PINYIN_OPTIONS: { id: PinyinMode; label: string; hint: string }[] = [
  { id: 'always_show', label: 'Tampil Penuh', hint: 'Ideal untuk Modul 0 & HSK 1' },
  { id: 'tap_to_reveal', label: 'Ketuk Pinyin', hint: 'Ketuk karakter Hanzi untuk memunculkan Pinyin & artinya sementara' },
  { id: 'hanzi_only', label: 'Hanzi Murni', hint: 'Standar membaca penuh untuk HSK 3–4' },
];

const PHASES = [
  { label: 'Fase 1: Fondasi UI & Living Panda Mascot', active: true },
  { label: 'Fase 2: Firebase Auth/Firestore, SRS SM-2 & Pinyin Fading', active: true },
  { label: 'Fase 3: Mesin Pelajaran 5 Tahap & Teacher Talk', active: true },
  { label: 'Fase 4: Hanzi Writer Canvas & Latihan Goresan', active: false },
  { label: 'Fase 5: Video Conversation Immersion Player', active: true },
  { label: 'Fase 6: Laoshi AI Context-Aware Floating Tutor', active: true },
  { label: 'Fase 7: Dataset Kurikulum Modul 0 hingga HSK 4', active: false },
];

export const ProfileTab: React.FC<ProfileTabProps> = ({ mood, onChangeMood }) => {
  const {
    profile,
    srsItems,
    firebaseUser,
    isCloudSynced,
    isFirebaseAvailable,
    authBusy,
    authNotice,
    clearAuthNotice,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOutUser,
    setPinyinMode,
    refillHearts,
  } = useUserData();

  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    clearAuthNotice();

    if (!emailInput.trim() || !emailInput.includes('@')) {
      setFormError('Masukkan alamat email yang valid.');
      return;
    }
    if (passwordInput.length < 6) {
      setFormError('Kata sandi minimal 6 karakter.');
      return;
    }

    if (emailMode === 'register') {
      await signUpWithEmail(displayNameInput.trim() || 'Pelajar Hanyu', emailInput, passwordInput);
    } else {
      await signInWithEmail(emailInput, passwordInput);
    }
  };

  return (
    <div className="space-y-5 pb-20">
      {/* User Account & Cloud Sync Card */}
      <section className="rounded-3xl bg-cream-100 border-2 border-cream-300 p-5 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white border-2 border-cream-300 flex items-center justify-center shrink-0">
            <PandaMiniAvatar size={52} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold text-ink-900 truncate">
              {profile.displayName}
            </h1>
            <p className="text-xs font-semibold text-ink-500 mt-0.5 truncate">
              {firebaseUser
                ? firebaseUser.email || 'Akun Terhubung'
                : 'Mode Tamu · Tersimpan Lokal'}
            </p>
            <div className="flex items-center gap-1.5 text-xs font-bold mt-1">
              {isCloudSynced ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-bamboo-600 shrink-0" />
                  <span className="text-bamboo-700">Sinkronisasi Cloud Firestore Aktif</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-honey-700 shrink-0" />
                  <span className="text-honey-700">
                    {firebaseUser
                      ? 'Menunggu Verifikasi Email (Lokal Aktif)'
                      : 'Guest Fallback (localStorage)'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Auth Controls */}
        {firebaseUser ? (
          <TactileButton
            variant="cream"
            size="sm"
            fullWidth
            disabled={authBusy}
            onClick={() => void signOutUser()}
          >
            <LogOut className="w-4 h-4" />
            <span>{authBusy ? 'Memproses...' : 'Keluar Akun'}</span>
          </TactileButton>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <TactileButton
                variant="bamboo"
                size="sm"
                disabled={authBusy || !isFirebaseAvailable}
                onClick={() => void signInWithGoogle()}
                fullWidth
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Google</span>
              </TactileButton>

              <TactileButton
                variant="cream"
                size="sm"
                disabled={authBusy || !isFirebaseAvailable}
                onClick={() => {
                  setShowEmailForm((v) => !v);
                  setFormError(null);
                }}
                fullWidth
              >
                <Mail className="w-4 h-4" />
                <span>Akun Email</span>
              </TactileButton>
            </div>

            {showEmailForm && (
              <form
                onSubmit={(e) => void handleEmailSubmit(e)}
                className="rounded-2xl bg-white border border-cream-300 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-cream-100">
                  <button
                    type="button"
                    onClick={() => setEmailMode('login')}
                    className={`min-h-[36px] rounded-lg text-xs font-bold cursor-pointer ${
                      emailMode === 'login'
                        ? 'bg-white text-bamboo-700 shadow-xs'
                        : 'text-ink-500'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmailMode('register')}
                    className={`min-h-[36px] rounded-lg text-xs font-bold cursor-pointer ${
                      emailMode === 'register'
                        ? 'bg-white text-bamboo-700 shadow-xs'
                        : 'text-ink-500'
                    }`}
                  >
                    Daftar Baru
                  </button>
                </div>

                {emailMode === 'register' && (
                  <div className="space-y-1">
                    <label
                      htmlFor="hanyu-name"
                      className="block text-[11px] font-bold text-ink-700"
                    >
                      Nama Panggilan
                    </label>
                    <input
                      id="hanyu-name"
                      type="text"
                      value={displayNameInput}
                      onChange={(e) => setDisplayNameInput(e.target.value)}
                      placeholder="Contoh: Budi"
                      className="w-full min-h-[40px] rounded-xl border border-cream-300 px-3 text-xs text-ink-900 bg-cream-50 focus:outline-none focus:ring-2 focus:ring-bamboo-500"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="hanyu-email"
                    className="block text-[11px] font-bold text-ink-700"
                  >
                    Email
                  </label>
                  <input
                    id="hanyu-email"
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder="nama@email.com"
                    className="w-full min-h-[40px] rounded-xl border border-cream-300 px-3 text-xs text-ink-900 bg-cream-50 focus:outline-none focus:ring-2 focus:ring-bamboo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="hanyu-password"
                    className="block text-[11px] font-bold text-ink-700"
                  >
                    Kata Sandi
                  </label>
                  <input
                    id="hanyu-password"
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full min-h-[40px] rounded-xl border border-cream-300 px-3 text-xs text-ink-900 bg-cream-50 focus:outline-none focus:ring-2 focus:ring-bamboo-500"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-semibold text-coral-600">{formError}</p>
                )}

                <TactileButton
                  type="submit"
                  variant="bamboo"
                  size="sm"
                  fullWidth
                  disabled={authBusy}
                >
                  {authBusy
                    ? 'Menghubungkan...'
                    : emailMode === 'login'
                      ? 'Masuk dengan Email'
                      : 'Daftar dengan Email'}
                </TactileButton>
              </form>
            )}
          </div>
        )}

        {authNotice && (
          <div
            role="status"
            className="rounded-2xl bg-white border border-cream-300 px-3.5 py-2.5 text-xs text-ink-700 leading-relaxed flex items-start justify-between gap-2"
          >
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={clearAuthNotice}
              className="text-bamboo-600 font-bold shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </section>

      {/* 3-Stat Summary */}
      <section
        aria-label="Ringkasan statistik belajar"
        className="grid grid-cols-3 gap-2.5"
      >
        <div className="rounded-2xl bg-white border-2 border-cream-300 p-3 text-center">
          <Flame className="w-5 h-5 text-honey-500 fill-honey-400 mx-auto" />
          <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
            {profile.streak}
          </p>
          <p className="text-[11px] font-semibold text-ink-500">Hari Streak</p>
        </div>

        <div className="rounded-2xl bg-white border-2 border-cream-300 p-3 text-center">
          <Zap className="w-5 h-5 text-bamboo-500 fill-bamboo-400 mx-auto" />
          <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
            {profile.xp}
          </p>
          <p className="text-[11px] font-semibold text-ink-500">Total XP</p>
        </div>

        <div className="rounded-2xl bg-white border-2 border-cream-300 p-3 text-center">
          <Heart className="w-5 h-5 text-coral-500 fill-coral-500 mx-auto" />
          <p className="font-display text-xl font-extrabold text-ink-900 tabular-nums mt-1">
            {profile.hearts}/{profile.maxHearts}
          </p>
          <p className="text-[11px] font-semibold text-ink-500">Hearts</p>
        </div>
      </section>

      {profile.hearts < profile.maxHearts && (
        <TactileButton variant="coral" size="sm" fullWidth onClick={refillHearts}>
          <Heart className="w-4 h-4 fill-white" />
          <span>Isi Ulang Hearts Penuh ({profile.maxHearts})</span>
        </TactileButton>
      )}

      {/* Interactive Gradual Pinyin Fading (<MandarinText />) */}
      <section className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-3">
        <div>
          <h2 className="text-sm font-extrabold text-ink-900">
            Mode Pinyin (Gradual Pinyin Fading)
          </h2>
          <p className="text-xs text-ink-500 mt-0.5">
            {PINYIN_OPTIONS.find((o) => o.id === profile.pinyinMode)?.hint}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-cream-100 border border-cream-300">
          {PINYIN_OPTIONS.map((option) => {
            const isSelected = profile.pinyinMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setPinyinMode(option.id)}
                aria-pressed={isSelected}
                className={`min-h-[40px] rounded-xl text-xs font-bold px-2 transition-colors cursor-pointer whitespace-nowrap truncate ${
                  isSelected
                    ? 'bg-white text-bamboo-600 shadow-xs border border-cream-300'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Live <MandarinText /> Demo */}
        <div className="rounded-2xl bg-cream-50 border border-cream-300 px-4 py-4 flex flex-col items-center text-center gap-1.5">
          <MandarinText
            hanzi="你好，我是包老师！"
            pinyin="Nǐ hǎo, wǒ shì Bāo Lǎoshī!"
            meaningId="Halo, aku Bao Laoshi!"
            size="md"
            align="center"
          />
          <p className="text-xs text-ink-500">
            {profile.pinyinMode === 'tap_to_reveal'
              ? 'Ketuk teks Hanzi di atas untuk memunculkan Pinyin & artinya sementara.'
              : 'Halo, aku Bao Laoshi!'}
          </p>
        </div>
      </section>

      {/* Progress & 7-Phase Roadmap */}
      <section className="rounded-3xl bg-white border-2 border-cream-300 p-4 space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-extrabold text-ink-900">
            Progres &amp; Peta Pengembangan
          </h2>
          <span className="text-[11px] font-semibold text-ink-500 tabular-nums">
            {profile.completedNodes.length} Unit · {srsItems.length} SRS
          </span>
        </div>
        <ol className="space-y-1.5">
          {PHASES.map((phase) => (
            <li
              key={phase.label}
              className={`text-xs leading-relaxed ${
                phase.active
                  ? 'font-bold text-bamboo-600'
                  : 'font-medium text-ink-500'
              }`}
            >
              {phase.label}
              {phase.active ? ' · Aktif' : ''}
            </li>
          ))}
        </ol>
      </section>

      {/* Quick Mood Demo Access */}
      <MoodDemoBar currentMood={mood} onSelectMood={onChangeMood} compact />
    </div>
  );
};
