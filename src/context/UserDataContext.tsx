import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { SAMPLE_UNITS } from '../data/units';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  auth,
  clampString,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  sanitizeId,
} from '../lib/firebase';
import { PinyinMode, SrsItem, SrsQuality, UserProfile, VocabItem } from '../types/app';
import { getTodayDateKey, updateDailyStreak } from '../utils/lessonHelpers';
import { calculateNextReview, createInitialSrsItem } from '../utils/srsEngine';

const GUEST_PROFILE_KEY = 'hanyu_guest_profile_v1';
const GUEST_SRS_KEY = 'hanyu_guest_srs_v1';

function buildDefaultGuestProfile(): UserProfile {
  return {
    uid: 'guest-local',
    displayName: 'Pelajar Hanyu',
    email: '',
    xp: 120,
    hearts: 5,
    maxHearts: 5,
    streak: 3,
    lastActiveDate: getTodayDateKey(),
    completedNodes: [],
    pinyinMode: 'always_show',
  };
}

function buildStarterSrsItems(): SrsItem[] {
  // Seed 3 starter cards from Modul 0 Unit 1 so Review Harian is immediately testable on first launch
  const starterUnit = SAMPLE_UNITS[0];
  if (!starterUnit) return [];
  const now = new Date();
  return starterUnit.vocabulary.slice(0, 3).map((vocab) =>
    createInitialSrsItem(vocab, starterUnit.unitId, now)
  );
}

function loadGuestProfile(): UserProfile {
  if (typeof window === 'undefined') return buildDefaultGuestProfile();
  try {
    const raw = window.localStorage.getItem(GUEST_PROFILE_KEY);
    if (!raw) return buildDefaultGuestProfile();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    return {
      ...buildDefaultGuestProfile(),
      ...parsed,
      completedNodes: Array.isArray(parsed.completedNodes)
        ? parsed.completedNodes.slice(0, BLUEPRINT_LIMITS.COMPLETED_NODES_MAX)
        : [],
    };
  } catch {
    return buildDefaultGuestProfile();
  }
}

function loadGuestSrsItems(): SrsItem[] {
  if (typeof window === 'undefined') return buildStarterSrsItems();
  try {
    const raw = window.localStorage.getItem(GUEST_SRS_KEY);
    if (!raw) {
      const seeded = buildStarterSrsItems();
      window.localStorage.setItem(GUEST_SRS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SrsItem[]) : buildStarterSrsItems();
  } catch {
    return buildStarterSrsItems();
  }
}

interface UserDataContextValue {
  profile: UserProfile;
  srsItems: SrsItem[];
  firebaseUser: User | null;
  authReady: boolean;
  isCloudSynced: boolean;
  isFirebaseAvailable: boolean;
  authBusy: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  setPinyinMode: (mode: PinyinMode) => void;
  awardXp: (amount: number) => void;
  loseHeart: () => void;
  refillHearts: () => void;
  completeUnit: (unitId: string, xpBonus: number, unitVocab: VocabItem[]) => void;
  recordSrsReview: (itemOrVocab: SrsItem | VocabItem, unitId: string, quality: SrsQuality) => SrsItem;
}

const UserDataContext = createContext<UserDataContextValue | null>(null);

export const UserDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile>(() => loadGuestProfile());
  const [srsItems, setSrsItems] = useState<SrsItem[]>(() => loadGuestSrsItems());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);
  const [authBusy, setAuthBusy] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const isCloudSynced = Boolean(
    isFirebaseConfigured && db && firebaseUser && firebaseUser.emailVerified
  );

  // Always mirror guest/local state to localStorage so reload never loses progress
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(GUEST_SRS_KEY, JSON.stringify(srsItems));
    } catch {
      // ignore storage quota errors
    }
  }, [srsItems]);

  // Helper: sync user profile to Firestore (strictly adhering to firebase-blueprint.json)
  const syncProfileToCloud = useCallback(
    async (nextProfile: UserProfile, isCreate = false) => {
      if (!isFirebaseConfigured || !db || !firebaseUser || !firebaseUser.emailVerified) return;
      const uid = sanitizeId(firebaseUser.uid, 'user');
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);

      const safeCompleted = nextProfile.completedNodes
        .map((n) => clampString(n, 64))
        .filter(Boolean)
        .slice(0, BLUEPRINT_LIMITS.COMPLETED_NODES_MAX);

      const safeDate = BLUEPRINT_LIMITS.DATE_PATTERN.test(nextProfile.lastActiveDate)
        ? nextProfile.lastActiveDate
        : getTodayDateKey();

      try {
        if (isCreate) {
          await setDoc(userRef, {
            uid,
            displayName: clampString(nextProfile.displayName || 'Pelajar Hanyu', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
            email: clampString(nextProfile.email || '', BLUEPRINT_LIMITS.EMAIL_MAX),
            xp: Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_XP, Math.round(nextProfile.xp))),
            hearts: Math.max(0, Math.min(nextProfile.maxHearts, Math.round(nextProfile.hearts))),
            maxHearts: Math.max(1, Math.min(BLUEPRINT_LIMITS.MAX_HEARTS, Math.round(nextProfile.maxHearts))),
            streak: Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_STREAK, Math.round(nextProfile.streak))),
            lastActiveDate: safeDate,
            completedNodes: safeCompleted,
            pinyinMode: nextProfile.pinyinMode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(userRef, {
            displayName: clampString(nextProfile.displayName || 'Pelajar Hanyu', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX),
            email: clampString(nextProfile.email || '', BLUEPRINT_LIMITS.EMAIL_MAX),
            xp: Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_XP, Math.round(nextProfile.xp))),
            hearts: Math.max(0, Math.min(nextProfile.maxHearts, Math.round(nextProfile.hearts))),
            streak: Math.max(0, Math.min(BLUEPRINT_LIMITS.MAX_STREAK, Math.round(nextProfile.streak))),
            lastActiveDate: safeDate,
            completedNodes: safeCompleted,
            pinyinMode: nextProfile.pinyinMode,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, userPath);
      }
    },
    [firebaseUser]
  );

  // Helper: sync single SRS item to Firestore subcollection
  const syncSrsItemToCloud = useCallback(
    async (item: SrsItem) => {
      if (!isFirebaseConfigured || !db || !firebaseUser || !firebaseUser.emailVerified) return;
      const uid = sanitizeId(firebaseUser.uid, 'user');
      const itemId = sanitizeId(item.id, 'srs_item');
      const itemPath = `users/${uid}/srsItems/${itemId}`;
      const itemRef = doc(db, 'users', uid, 'srsItems', itemId);

      try {
        const existingSnap = await getDoc(itemRef);
        const safePayload = {
          hanzi: clampString(item.hanzi, BLUEPRINT_LIMITS.HANZI_MAX) || '汉',
          pinyin: clampString(item.pinyin, BLUEPRINT_LIMITS.PINYIN_MAX) || 'han',
          meaningId: clampString(item.meaningId, BLUEPRINT_LIMITS.MEANING_MAX) || 'kosakata',
          radical: clampString(item.radical || '', BLUEPRINT_LIMITS.RADICAL_MAX),
          phoneticComponent: clampString(item.phoneticComponent || '', BLUEPRINT_LIMITS.PHONETIC_MAX),
          mnemonic: clampString(item.mnemonic || '', BLUEPRINT_LIMITS.MNEMONIC_MAX),
          interval: Math.max(0, Math.min(3650, Number(item.interval) || 0)),
          repetition: Math.max(0, Math.min(1000, Math.floor(item.repetition || 0))),
          easeFactor: Math.max(
            BLUEPRINT_LIMITS.EASE_MIN,
            Math.min(BLUEPRINT_LIMITS.EASE_MAX, Number(item.easeFactor) || 2.5)
          ),
          nextReviewDate: clampString(item.nextReviewDate || new Date().toISOString(), 40),
          lastReviewedAt: clampString(item.lastReviewedAt || '', 40),
          updatedAt: serverTimestamp(),
        };

        if (existingSnap.exists()) {
          await updateDoc(itemRef, safePayload);
        } else {
          await setDoc(itemRef, {
            id: itemId,
            userId: uid,
            unitId: sanitizeId(item.unitId, 'm0-u01').slice(0, 64),
            ...safePayload,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, itemPath);
      }
    },
    [firebaseUser]
  );

  // Subscribe to Firebase Auth state changes and hydrate Cloud Firestore when signed in
  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setAuthReady(true);
      return;
    }

    const firestore = db;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (!user) {
        setProfile(loadGuestProfile());
        setSrsItems(loadGuestSrsItems());
        return;
      }

      if (!user.emailVerified) {
        setAuthNotice(
          'Email kamu belum terverifikasi. Cek kotak masuk untuk memverifikasi akun agar sinkronisasi Cloud aktif. Progres tetap tersimpan di perangkat ini.'
        );
        return;
      }

      const uid = sanitizeId(user.uid, 'user');
      const userRef = doc(firestore, 'users', uid);

      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          const hydratedProfile: UserProfile = {
            uid,
            displayName: String(data.displayName || user.displayName || 'Pelajar Hanyu'),
            email: String(data.email || user.email || ''),
            xp: Number(data.xp ?? 0),
            hearts: Number(data.hearts ?? 5),
            maxHearts: Number(data.maxHearts ?? 5),
            streak: Number(data.streak ?? 1),
            lastActiveDate: String(data.lastActiveDate || getTodayDateKey()),
            completedNodes: Array.isArray(data.completedNodes) ? data.completedNodes : [],
            pinyinMode:
              data.pinyinMode === 'tap_to_reveal' || data.pinyinMode === 'hanzi_only'
                ? data.pinyinMode
                : 'always_show',
          };
          setProfile(hydratedProfile);

          // Load user's SRS items bounded by limit(100)
          const srsPath = `users/${uid}/srsItems`;
          const srsQuery = query(
            collection(firestore, srsPath),
            where('userId', '==', uid),
            limit(100)
          );
          const srsSnap = await getDocs(srsQuery);
          if (!srsSnap.empty) {
            const loadedSrs: SrsItem[] = srsSnap.docs.map((d) => {
              const s = d.data();
              return {
                id: String(s.id || d.id),
                unitId: String(s.unitId || 'm0-u01'),
                hanzi: String(s.hanzi || ''),
                pinyin: String(s.pinyin || ''),
                meaningId: String(s.meaningId || ''),
                radical: String(s.radical || ''),
                phoneticComponent: String(s.phoneticComponent || ''),
                mnemonic: String(s.mnemonic || ''),
                interval: Number(s.interval ?? 0),
                repetition: Number(s.repetition ?? 0),
                easeFactor: Number(s.easeFactor ?? 2.5),
                nextReviewDate: String(s.nextReviewDate || new Date().toISOString()),
                lastReviewedAt: String(s.lastReviewedAt || ''),
              };
            });
            setSrsItems(loadedSrs);
          }
        } else {
          // First time cloud sign-in: migrate current guest progress into Firestore
          const localProfile = loadGuestProfile();
          const mergedProfile: UserProfile = {
            ...localProfile,
            uid,
            displayName: clampString(
              user.displayName || localProfile.displayName || 'Pelajar Hanyu',
              BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
            ),
            email: clampString(user.email || '', BLUEPRINT_LIMITS.EMAIL_MAX),
          };
          setProfile(mergedProfile);
          await setDoc(userRef, {
            uid,
            displayName: mergedProfile.displayName,
            email: mergedProfile.email,
            xp: mergedProfile.xp,
            hearts: mergedProfile.hearts,
            maxHearts: mergedProfile.maxHearts,
            streak: mergedProfile.streak,
            lastActiveDate: mergedProfile.lastActiveDate,
            completedNodes: mergedProfile.completedNodes.slice(0, BLUEPRINT_LIMITS.COMPLETED_NODES_MAX),
            pinyinMode: mergedProfile.pinyinMode,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        // Log cleanly and keep local mode usable without crashing the UI
        console.warn('Cloud profile sync warning:', err);
        setAuthNotice('Gagal menyinkronkan cloud sementara. Progres tetap disimpan lokal.');
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth || !googleProvider) {
      setAuthNotice('Firebase belum dikonfigurasi. Aplikasi berjalan mulus dalam Mode Tamu.');
      return;
    }
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthNotice('Jendela masuk Google ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setAuthNotice('Browser memblokir popup masuk Google. Izinkan popup lalu coba lagi.');
      } else {
        setAuthNotice('Gagal masuk dengan Google. Kamu tetap bisa belajar dalam Mode Tamu.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!auth) {
      setAuthNotice('Firebase belum dikonfigurasi. Aplikasi berjalan dalam Mode Tamu.');
      return;
    }
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthNotice(
          'Login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password). Gunakan Google Sign-In atau aktifkan terlebih dahulu.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setAuthNotice('Email atau kata sandi tidak cocok.');
      } else {
        setAuthNotice('Gagal masuk dengan email. Periksa kembali data akunmu.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signUpWithEmail = useCallback(async (name: string, email: string, password: string) => {
    if (!auth) {
      setAuthNotice('Firebase belum dikonfigurasi. Aplikasi berjalan dalam Mode Tamu.');
      return;
    }
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const safeName = clampString(name || 'Pelajar Hanyu', BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
      await updateProfile(cred.user, { displayName: safeName });
      await sendEmailVerification(cred.user);
      setAuthNotice(
        'Akun berhasil dibuat! Cek emailmu untuk verifikasi agar sinkronisasi Cloud aktif.'
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setAuthNotice(
          'Pendaftaran Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password). Gunakan Google Sign-In untuk masuk instan.'
        );
      } else if (code === 'auth/email-already-in-use') {
        setAuthNotice('Email ini sudah terdaftar. Silakan pilih tab Masuk.');
      } else if (code === 'auth/weak-password') {
        setAuthNotice('Kata sandi minimal 6 karakter.');
      } else {
        setAuthNotice('Gagal mendaftar dengan email.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    setAuthBusy(true);
    try {
      await signOut(auth);
      setAuthNotice('Berhasil keluar. Sekarang kamu menggunakan Mode Tamu (tersimpan lokal).');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const setPinyinMode = useCallback(
    (pinyinMode: PinyinMode) => {
      setProfile((prev) => {
        const next = { ...prev, pinyinMode };
        void syncProfileToCloud(next).catch(() => {});
        return next;
      });
    },
    [syncProfileToCloud]
  );

  const awardXp = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      setProfile((prev) => {
        const today = getTodayDateKey();
        const streakState = updateDailyStreak(prev.streak, prev.lastActiveDate, today);
        const next: UserProfile = {
          ...prev,
          xp: Math.min(BLUEPRINT_LIMITS.MAX_XP, prev.xp + amount),
          streak: streakState.streak,
          lastActiveDate: streakState.lastActiveDate,
        };
        void syncProfileToCloud(next).catch(() => {});
        return next;
      });
    },
    [syncProfileToCloud]
  );

  const loseHeart = useCallback(() => {
    setProfile((prev) => {
      const next: UserProfile = {
        ...prev,
        hearts: Math.max(0, prev.hearts - 1),
      };
      void syncProfileToCloud(next).catch(() => {});
      return next;
    });
  }, [syncProfileToCloud]);

  const refillHearts = useCallback(() => {
    setProfile((prev) => {
      const next: UserProfile = {
        ...prev,
        hearts: prev.maxHearts,
      };
      void syncProfileToCloud(next).catch(() => {});
      return next;
    });
  }, [syncProfileToCloud]);

  const recordSrsReview = useCallback(
    (itemOrVocab: SrsItem | VocabItem, unitId: string, quality: SrsQuality): SrsItem => {
      const now = new Date();
      let updatedResult: SrsItem | null = null;

      setSrsItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.id === itemOrVocab.id);
        const baseItem: SrsItem =
          existingIndex >= 0
            ? prev[existingIndex]
            : 'easeFactor' in itemOrVocab
              ? itemOrVocab
              : createInitialSrsItem(itemOrVocab, unitId, now);

        const nextItem = calculateNextReview(baseItem, quality, now);
        updatedResult = nextItem;
        void syncSrsItemToCloud(nextItem).catch(() => {});

        if (existingIndex >= 0) {
          const clone = [...prev];
          clone[existingIndex] = nextItem;
          return clone;
        }
        return [nextItem, ...prev];
      });

      if (!updatedResult) {
        const fallbackBase: SrsItem =
          'easeFactor' in itemOrVocab
            ? itemOrVocab
            : createInitialSrsItem(itemOrVocab, unitId, now);
        updatedResult = calculateNextReview(fallbackBase, quality, now);
      }

      return updatedResult;
    },
    [syncSrsItemToCloud]
  );

  const completeUnit = useCallback(
    (unitId: string, xpBonus: number, unitVocab: VocabItem[]) => {
      const today = getTodayDateKey();
      const now = new Date();

      setProfile((prev) => {
        const streakState = updateDailyStreak(prev.streak, prev.lastActiveDate, today);
        const completedNodes = prev.completedNodes.includes(unitId)
          ? prev.completedNodes
          : [...prev.completedNodes, unitId].slice(0, BLUEPRINT_LIMITS.COMPLETED_NODES_MAX);
        const next: UserProfile = {
          ...prev,
          xp: Math.min(BLUEPRINT_LIMITS.MAX_XP, prev.xp + Math.max(0, xpBonus)),
          streak: streakState.streak,
          lastActiveDate: streakState.lastActiveDate,
          completedNodes,
        };
        void syncProfileToCloud(next).catch(() => {});
        return next;
      });

      // Ensure all vocabulary items from the completed unit are enrolled in the SRS deck
      setSrsItems((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const additions: SrsItem[] = [];
        for (const vocab of unitVocab) {
          if (!existingIds.has(vocab.id)) {
            const newItem = createInitialSrsItem(vocab, unitId, now);
            additions.push(newItem);
            void syncSrsItemToCloud(newItem).catch(() => {});
          }
        }
        return additions.length > 0 ? [...additions, ...prev] : prev;
      });
    },
    [syncProfileToCloud, syncSrsItemToCloud]
  );

  const value = useMemo<UserDataContextValue>(
    () => ({
      profile,
      srsItems,
      firebaseUser,
      authReady,
      isCloudSynced,
      isFirebaseAvailable: isFirebaseConfigured,
      authBusy,
      authNotice,
      clearAuthNotice: () => setAuthNotice(null),
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOutUser,
      setPinyinMode,
      awardXp,
      loseHeart,
      refillHearts,
      completeUnit,
      recordSrsReview,
    }),
    [
      profile,
      srsItems,
      firebaseUser,
      authReady,
      isCloudSynced,
      authBusy,
      authNotice,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      signOutUser,
      setPinyinMode,
      awardXp,
      loseHeart,
      refillHearts,
      completeUnit,
      recordSrsReview,
    ]
  );

  return <UserDataContext.Provider value={value}>{children}</UserDataContext.Provider>;
};

export function useUserData(): UserDataContextValue {
  const ctx = useContext(UserDataContext);
  if (!ctx) {
    throw new Error('useUserData must be used inside UserDataProvider');
  }
  return ctx;
}
