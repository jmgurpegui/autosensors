import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { SENSORS } from '../data/sensors';
import { computeNextMastery, isSensorMastered } from '../lib/spacedRepetition';
import type {
  FpGroup,
  GameSession,
  LeaderboardEntry,
  QuizMode,
  SensorMastery,
  UserProfile,
} from '../types';

const VALID_GROUPS: FpGroup[] = ['EMV1', 'EMV2', 'AUT1', 'AUT2', 'ICEAV', 'Otro'];
const GUEST_STORAGE_KEY = 'sensorquiz_fp_guest_state_v1';

interface GuestState {
  masteryMap: Record<number, SensorMastery>;
  sessions: GameSession[];
  totalXp: number;
  bestStreak: number;
  totalAnswered: number;
  totalCorrect: number;
  gamesPlayed: number;
}

const DEFAULT_GUEST_STATE: GuestState = {
  masteryMap: {},
  sessions: [],
  totalXp: 0,
  bestStreak: 0,
  totalAnswered: 0,
  totalCorrect: 0,
  gamesPlayed: 0,
};

function sanitizeAlias(raw: string, fallback = 'Alumno FP'): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (cleaned.length >= 2) return cleaned;
  return fallback;
}

function sanitizeFpGroup(raw: string | undefined): FpGroup {
  if (raw && VALID_GROUPS.includes(raw as FpGroup)) {
    return raw as FpGroup;
  }
  return 'EMV1';
}

function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw.slice(0, 500);
}

function timestampToMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function loadGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST_STATE;
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return {
      masteryMap: parsed.masteryMap ?? {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions.slice(0, 20) : [],
      totalXp: Number.isFinite(parsed.totalXp) ? Number(parsed.totalXp) : 0,
      bestStreak: Number.isFinite(parsed.bestStreak) ? Number(parsed.bestStreak) : 0,
      totalAnswered: Number.isFinite(parsed.totalAnswered) ? Number(parsed.totalAnswered) : 0,
      totalCorrect: Number.isFinite(parsed.totalCorrect) ? Number(parsed.totalCorrect) : 0,
      gamesPlayed: Number.isFinite(parsed.gamesPlayed) ? Number(parsed.gamesPlayed) : 0,
    };
  } catch {
    return DEFAULT_GUEST_STATE;
  }
}

interface RecordRoundPayload {
  mode: QuizMode;
  categoryFilter: string;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
  maxStreak: number;
  durationSec: number;
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  authBusy: boolean;
  authError: string | null;
  profile: UserProfile | null;
  needsOnboarding: boolean;
  dismissOnboarding: () => void;
  masteryMap: Record<number, SensorMastery>;
  sessions: GameSession[];
  leaderboard: LeaderboardEntry[];
  leaderboardLoading: boolean;
  myStats: {
    totalXp: number;
    bestStreak: number;
    accuracy: number;
    totalAnswered: number;
    totalCorrect: number;
    masteredCount: number;
    gamesPlayed: number;
  };
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  updateProfileInfo: (alias: string, fpGroup: FpGroup) => Promise<void>;
  recordSensorAnswer: (
    sensorId: number,
    isCorrect: boolean,
    usedHint: boolean
  ) => Promise<SensorMastery>;
  recordRoundComplete: (payload: RecordRoundPayload) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const [guestState, setGuestState] = useState<GuestState>(() => loadGuestState());
  const [cloudMasteryMap, setCloudMasteryMap] = useState<Record<number, SensorMastery>>({});
  const [cloudSessions, setCloudSessions] = useState<GameSession[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const persistedMasteryIdsRef = useRef<Set<number>>(new Set());
  const cloudMasteryRef = useRef<Record<number, SensorMastery>>({});
  cloudMasteryRef.current = cloudMasteryMap;

  const myLeaderboardEntry = useMemo(
    () => (user ? leaderboard.find((e) => e.uid === user.uid) ?? null : null),
    [leaderboard, user]
  );

  const saveGuestState = useCallback((updater: (prev: GuestState) => GuestState) => {
    setGuestState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors in restricted frames
      }
      return next;
    });
  }, []);

  // Ensure user profile + public leaderboard document exist atomically on sign-in
  const ensureUserDocuments = useCallback(async (firebaseUser: User) => {
    const uid = firebaseUser.uid;
    const userPath = `users/${uid}`;
    const lbPath = `leaderboard/${uid}`;
    const userRef = doc(db, 'users', uid);
    const lbRef = doc(db, 'leaderboard', uid);

    let existingProfile: UserProfile | null = null;
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const d = snap.data();
        existingProfile = {
          uid,
          alias: sanitizeAlias(String(d.alias ?? '')),
          fpGroup: sanitizeFpGroup(typeof d.fpGroup === 'string' ? d.fpGroup : undefined),
          photoURL: sanitizePhotoUrl(typeof d.photoURL === 'string' ? d.photoURL : firebaseUser.photoURL),
          email: String(d.email ?? firebaseUser.email ?? '').slice(0, 200),
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }

    if (existingProfile) {
      setProfile(existingProfile);
      // Verify leaderboard document exists too
      try {
        const lbSnap = await getDoc(lbRef);
        if (!lbSnap.exists()) {
          await setDoc(lbRef, {
            uid,
            alias: existingProfile.alias,
            photoURL: existingProfile.photoURL,
            fpGroup: existingProfile.fpGroup,
            visibility: 'public',
            totalXp: 0,
            bestStreak: 0,
            accuracy: 0,
            totalAnswered: 0,
            totalCorrect: 0,
            masteredCount: 0,
            gamesPlayed: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, lbPath);
      }
      return;
    }

    // First-time sign-in: create private profile + public leaderboard entry atomically
    const defaultAlias = sanitizeAlias(
      firebaseUser.displayName ?? firebaseUser.email?.split('@')[0] ?? 'Alumno FP'
    );
    const defaultPhoto = sanitizePhotoUrl(firebaseUser.photoURL);
    const defaultEmail = (firebaseUser.email ?? `${uid}@student.local`).slice(0, 200);
    const defaultGroup: FpGroup = 'EMV1';

    const batch = writeBatch(db);
    batch.set(userRef, {
      uid,
      alias: defaultAlias,
      fpGroup: defaultGroup,
      photoURL: defaultPhoto,
      email: defaultEmail,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(lbRef, {
      uid,
      alias: defaultAlias,
      photoURL: defaultPhoto,
      fpGroup: defaultGroup,
      visibility: 'public',
      totalXp: 0,
      bestStreak: 0,
      accuracy: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      masteredCount: 0,
      gamesPlayed: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      setProfile({
        uid,
        alias: defaultAlias,
        fpGroup: defaultGroup,
        photoURL: defaultPhoto,
        email: defaultEmail,
      });
      setNeedsOnboarding(true);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `${userPath} + ${lbPath}`);
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setCloudMasteryMap({});
        setCloudSessions([]);
        setLeaderboard([]);
        setNeedsOnboarding(false);
        persistedMasteryIdsRef.current = new Set();
      } else {
        void ensureUserDocuments(firebaseUser);
      }
    });
    return () => unsub();
  }, [ensureUserDocuments]);

  // Real-time Firestore listeners (ONLY active when authenticated & authReady)
  useEffect(() => {
    if (!authReady || !user) {
      setLeaderboardLoading(false);
      return;
    }

    const uid = user.uid;
    setLeaderboardLoading(true);

    // 1. Live public leaderboard listener
    const lbQuery = query(
      collection(db, 'leaderboard'),
      where('visibility', '==', 'public')
    );
    const unsubLb = onSnapshot(
      lbQuery,
      (snapshot) => {
        const entries: LeaderboardEntry[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: String(d.uid ?? docSnap.id),
            alias: String(d.alias ?? 'Alumno FP'),
            photoURL: String(d.photoURL ?? ''),
            fpGroup: sanitizeFpGroup(typeof d.fpGroup === 'string' ? d.fpGroup : undefined),
            visibility: 'public',
            totalXp: Number(d.totalXp ?? 0),
            bestStreak: Number(d.bestStreak ?? 0),
            accuracy: Number(d.accuracy ?? 0),
            totalAnswered: Number(d.totalAnswered ?? 0),
            totalCorrect: Number(d.totalCorrect ?? 0),
            masteredCount: Number(d.masteredCount ?? 0),
            gamesPlayed: Number(d.gamesPlayed ?? 0),
          };
        });
        entries.sort(
          (a, b) =>
            b.totalXp - a.totalXp ||
            b.masteredCount - a.masteredCount ||
            b.accuracy - a.accuracy
        );
        setLeaderboard(entries);
        setLeaderboardLoading(false);
      },
      (error) => {
        setLeaderboardLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'leaderboard');
      }
    );

    // 2. Spaced repetition mastery listener
    const masteryPath = `users/${uid}/mastery`;
    const masteryQuery = query(
      collection(db, 'users', uid, 'mastery'),
      where('uid', '==', uid)
    );
    const unsubMastery = onSnapshot(
      masteryQuery,
      (snapshot) => {
        const map: Record<number, SensorMastery> = {};
        const ids = new Set<number>();
        snapshot.docs.forEach((docSnap) => {
          const d = docSnap.data();
          const sensorId = Number(d.sensorId ?? docSnap.id);
          if (sensorId >= 1 && sensorId <= SENSORS.length) {
            ids.add(sensorId);
            map[sensorId] = {
              uid,
              sensorId,
              box: Number(d.box ?? 0),
              correctCount: Number(d.correctCount ?? 0),
              wrongCount: Number(d.wrongCount ?? 0),
              lastResult: d.lastResult === 'wrong' ? 'wrong' : 'correct',
              nextReviewMs: Number(d.nextReviewMs ?? 0),
            };
          }
        });
        persistedMasteryIdsRef.current = ids;
        setCloudMasteryMap(map);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, masteryPath);
      }
    );

    // 3. Recent sessions listener
    const sessionsPath = `users/${uid}/sessions`;
    const sessionsQuery = query(
      collection(db, 'users', uid, 'sessions'),
      where('uid', '==', uid)
    );
    const unsubSessions = onSnapshot(
      sessionsQuery,
      (snapshot) => {
        const list: GameSession[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            uid,
            mode: (d.mode as QuizMode) ?? 'photo',
            categoryFilter: String(d.categoryFilter ?? 'Todos'),
            score: Number(d.score ?? 0),
            correctAnswers: Number(d.correctAnswers ?? 0),
            totalQuestions: Number(d.totalQuestions ?? 1),
            maxStreak: Number(d.maxStreak ?? 0),
            durationSec: Number(d.durationSec ?? 1),
            createdAtMs: timestampToMs(d.createdAt),
          };
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudSessions(list.slice(0, 25));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, sessionsPath);
      }
    );

    return () => {
      unsubLb();
      unsubMastery();
      unsubSessions();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'No se pudo iniciar sesión con Google.';
      if (!message.includes('popup-closed-by-user')) {
        setAuthError('No se pudo completar el acceso con Google. Comprueba las ventanas emergentes e inténtalo de nuevo.');
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const updateProfileInfo = useCallback(
    async (rawAlias: string, rawGroup: FpGroup) => {
      if (!user) return;
      const uid = user.uid;
      const cleanAlias = sanitizeAlias(rawAlias, profile?.alias ?? 'Alumno FP');
      const cleanGroup = sanitizeFpGroup(rawGroup);
      const cleanPhoto = sanitizePhotoUrl(user.photoURL ?? profile?.photoURL);

      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        alias: cleanAlias,
        fpGroup: cleanGroup,
        photoURL: cleanPhoto,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'leaderboard', uid), {
        alias: cleanAlias,
        fpGroup: cleanGroup,
        photoURL: cleanPhoto,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        setProfile((prev) =>
          prev
            ? { ...prev, alias: cleanAlias, fpGroup: cleanGroup, photoURL: cleanPhoto }
            : {
                uid,
                alias: cleanAlias,
                fpGroup: cleanGroup,
                photoURL: cleanPhoto,
                email: user.email ?? '',
              }
        );
        setNeedsOnboarding(false);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid} + leaderboard/${uid}`);
      }
    },
    [profile, user]
  );

  const recordSensorAnswer = useCallback(
    async (sensorId: number, isCorrect: boolean, usedHint: boolean): Promise<SensorMastery> => {
      const clampedId = Math.max(1, Math.min(SENSORS.length, Math.round(sensorId)));
      if (!user) {
        const next = computeNextMastery(
          'guest',
          clampedId,
          guestState.masteryMap[clampedId],
          isCorrect,
          usedHint
        );
        saveGuestState((prev) => ({
          ...prev,
          masteryMap: { ...prev.masteryMap, [clampedId]: next },
        }));
        return next;
      }

      const uid = user.uid;
      const prev = cloudMasteryRef.current[clampedId];
      const next = computeNextMastery(uid, clampedId, prev, isCorrect, usedHint);
      const docPath = `users/${uid}/mastery/${clampedId}`;
      const docRef = doc(db, 'users', uid, 'mastery', String(clampedId));

      // Optimistic local state update for zero-latency UI
      setCloudMasteryMap((curr) => ({ ...curr, [clampedId]: next }));

      const alreadyExists = persistedMasteryIdsRef.current.has(clampedId);
      try {
        if (alreadyExists) {
          await updateDoc(docRef, {
            box: next.box,
            correctCount: Math.min(10000, next.correctCount),
            wrongCount: Math.min(10000, next.wrongCount),
            lastResult: next.lastResult,
            nextReviewMs: Math.min(4102444800000, Math.max(0, next.nextReviewMs)),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            uid,
            sensorId: clampedId,
            box: next.box,
            correctCount: Math.min(10000, next.correctCount),
            wrongCount: Math.min(10000, next.wrongCount),
            lastResult: next.lastResult,
            nextReviewMs: Math.min(4102444800000, Math.max(0, next.nextReviewMs)),
            updatedAt: serverTimestamp(),
          });
          persistedMasteryIdsRef.current.add(clampedId);
        }
      } catch (error) {
        handleFirestoreError(
          error,
          alreadyExists ? OperationType.UPDATE : OperationType.CREATE,
          docPath
        );
      }
      return next;
    },
    [guestState.masteryMap, saveGuestState, user]
  );

  const recordRoundComplete = useCallback(
    async (payload: RecordRoundPayload) => {
      const score = Math.max(0, Math.min(50000, Math.round(payload.score)));
      const totalQuestions = Math.max(1, Math.min(50, Math.round(payload.totalQuestions)));
      const correctAnswers = Math.max(0, Math.min(totalQuestions, Math.round(payload.correctAnswers)));
      const maxStreak = Math.max(0, Math.min(totalQuestions, Math.round(payload.maxStreak)));
      const durationSec = Math.max(1, Math.min(3600, Math.round(payload.durationSec)));
      const categoryFilter = payload.categoryFilter.trim().slice(0, 40) || 'Todos';

      if (!user) {
        saveGuestState((prev) => {
          const totalAnswered = prev.totalAnswered + totalQuestions;
          const totalCorrect = prev.totalCorrect + correctAnswers;
          const session: GameSession = {
            id: `guest_${Date.now()}`,
            uid: 'guest',
            mode: payload.mode,
            categoryFilter,
            score,
            correctAnswers,
            totalQuestions,
            maxStreak,
            durationSec,
            createdAtMs: Date.now(),
          };
          return {
            ...prev,
            sessions: [session, ...prev.sessions].slice(0, 20),
            totalXp: prev.totalXp + score,
            bestStreak: Math.max(prev.bestStreak, maxStreak),
            totalAnswered,
            totalCorrect,
            gamesPlayed: prev.gamesPlayed + 1,
          };
        });
        return;
      }

      const uid = user.uid;
      const sessionId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      let currentEntry = myLeaderboardEntry;

      if (!currentEntry) {
        try {
          const lbSnap = await getDoc(doc(db, 'leaderboard', uid));
          if (lbSnap.exists()) {
            const d = lbSnap.data();
            currentEntry = {
              uid,
              alias: String(d.alias ?? 'Alumno FP'),
              photoURL: String(d.photoURL ?? ''),
              fpGroup: sanitizeFpGroup(typeof d.fpGroup === 'string' ? d.fpGroup : undefined),
              visibility: 'public',
              totalXp: Number(d.totalXp ?? 0),
              bestStreak: Number(d.bestStreak ?? 0),
              accuracy: Number(d.accuracy ?? 0),
              totalAnswered: Number(d.totalAnswered ?? 0),
              totalCorrect: Number(d.totalCorrect ?? 0),
              masteredCount: Number(d.masteredCount ?? 0),
              gamesPlayed: Number(d.gamesPlayed ?? 0),
            };
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `leaderboard/${uid}`);
        }
      }

      const nextTotalXp = Math.min(10000000, (currentEntry?.totalXp ?? 0) + score);
      const nextBestStreak = Math.min(500, Math.max(currentEntry?.bestStreak ?? 0, maxStreak));
      const nextTotalAnswered = Math.min(100000, (currentEntry?.totalAnswered ?? 0) + totalQuestions);
      const nextTotalCorrect = Math.min(
        nextTotalAnswered,
        (currentEntry?.totalCorrect ?? 0) + correctAnswers
      );
      const nextAccuracy =
        nextTotalAnswered > 0
          ? Math.max(0, Math.min(100, Math.round((nextTotalCorrect / nextTotalAnswered) * 100)))
          : 0;
      const nextMasteredCount = Math.min(
        SENSORS.length,
        SENSORS.filter((s) => isSensorMastered(cloudMasteryRef.current[s.id])).length
      );
      const nextGamesPlayed = Math.min(10000, (currentEntry?.gamesPlayed ?? 0) + 1);

      const batch = writeBatch(db);
      batch.set(doc(db, 'users', uid, 'sessions', sessionId), {
        uid,
        mode: payload.mode,
        categoryFilter,
        score,
        correctAnswers,
        totalQuestions,
        maxStreak,
        durationSec,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'leaderboard', uid), {
        totalXp: nextTotalXp,
        bestStreak: nextBestStreak,
        accuracy: nextAccuracy,
        totalAnswered: nextTotalAnswered,
        totalCorrect: nextTotalCorrect,
        masteredCount: nextMasteredCount,
        gamesPlayed: nextGamesPlayed,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.WRITE,
          `users/${uid}/sessions/${sessionId} + leaderboard/${uid}`
        );
      }
    },
    [myLeaderboardEntry, saveGuestState, user]
  );

  const masteryMap = user ? cloudMasteryMap : guestState.masteryMap;
  const sessions = user ? cloudSessions : guestState.sessions;

  const myStats = useMemo(() => {
    const masteredCount = SENSORS.filter((s) => isSensorMastered(masteryMap[s.id])).length;
    if (user && myLeaderboardEntry) {
      return {
        totalXp: myLeaderboardEntry.totalXp,
        bestStreak: myLeaderboardEntry.bestStreak,
        accuracy: myLeaderboardEntry.accuracy,
        totalAnswered: myLeaderboardEntry.totalAnswered,
        totalCorrect: myLeaderboardEntry.totalCorrect,
        masteredCount,
        gamesPlayed: myLeaderboardEntry.gamesPlayed,
      };
    }
    const accuracy =
      guestState.totalAnswered > 0
        ? Math.round((guestState.totalCorrect / guestState.totalAnswered) * 100)
        : 0;
    return {
      totalXp: guestState.totalXp,
      bestStreak: guestState.bestStreak,
      accuracy,
      totalAnswered: guestState.totalAnswered,
      totalCorrect: guestState.totalCorrect,
      masteredCount,
      gamesPlayed: guestState.gamesPlayed,
    };
  }, [guestState, masteryMap, myLeaderboardEntry, user]);

  const dismissOnboarding = useCallback(() => setNeedsOnboarding(false), []);

  const value: AppContextValue = {
    user,
    authReady,
    authBusy,
    authError,
    profile,
    needsOnboarding,
    dismissOnboarding,
    masteryMap,
    sessions,
    leaderboard,
    leaderboardLoading,
    myStats,
    signInWithGoogle,
    signOutUser,
    updateProfileInfo,
    recordSensorAnswer,
    recordRoundComplete,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
}
