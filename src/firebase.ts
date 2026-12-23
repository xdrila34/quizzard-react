import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { Platform } from 'react-native';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  CodingCourse,
  CourseLesson,
  CsvLibraryEntry,
  LessonTestCase,
  QuizAttemptRecord,
  SavedDeck,
  UserProfileRecord,
} from './types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

const LIMITS = {
  DISPLAY_NAME_MAX: 100,
  PHOTO_URL_MAX: 500,
  EMAIL_MAX: 254,
  TITLE_MAX: 140,
  FILENAME_MAX: 140,
  CSV_CONTENT_MIN: 5,
  CSV_CONTENT_MAX: 250_000,
  FILE_SIZE_MAX: 250_000,
  MAX_ITEMS: 50,
} as const;

const DOC_ID_RE = /^[a-zA-Z0-9_\-]{1,128}$/;
const UNSAFE_MULTILINE_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function initAuth(): Auth {
  if (Platform.OS === 'web') {
    return getAuth(app);
  }
  try {
    // getReactNativePersistence is exposed by firebase/auth in RN environments
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const authModule = require('firebase/auth') as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => unknown;
    };
    if (typeof authModule.getReactNativePersistence === 'function') {
      return initializeAuth(app, {
        persistence: authModule.getReactNativePersistence(AsyncStorage) as never,
      });
    }
  } catch {
    // Already initialized or persistence unavailable — fall back to getAuth
  }
  return getAuth(app);
}

export const auth = initAuth();
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const OAUTH_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || firebaseConfig.oAuthClientId || '';

function utf8ByteLength(str: string): number {
  let bytes = 0;
  for (let i = 0; i < str.length; i += 1) {
    const code = str.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff) {
      i += 1;
      bytes += 4;
    } else bytes += 3;
  }
  return bytes;
}

function timestampToMs(ts: unknown): number {
  if (ts && typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  return Date.now();
}

function clampString(value: string, maxLen: number, fallback: string): string {
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function sanitizeFileName(raw: string): string {
  const base = raw.replace(/[\\/]/g, '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  const safe = (base || 'study-deck.csv').slice(0, LIMITS.FILENAME_MAX);
  return safe.toLowerCase().endsWith('.csv') ? safe : `${safe.slice(0, 136)}.csv`;
}

function sanitizeTitle(raw: string, fallbackFile: string): string {
  const fromRaw = clampString(raw, LIMITS.TITLE_MAX, '');
  if (fromRaw) return fromRaw;
  const fromFile = fallbackFile.replace(/\.csv$/i, '').replace(/[-_]+/g, ' ').trim();
  return clampString(fromFile, LIMITS.TITLE_MAX, 'Study Deck');
}

function sanitizePhotoUrl(raw: string | null | undefined): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed.slice(0, LIMITS.PHOTO_URL_MAX);
  }
  return '';
}

function assertValidId(value: string, label: string): string {
  if (!DOC_ID_RE.test(value)) {
    throw new Error(`Invalid ${label}.`);
  }
  return value;
}

// Identical hash to web src/firebase-client.ts so CSVs deduplicate across web & mobile
export function computeCsvDocId(
  csvType: 'quiz' | 'flashcards',
  fileName: string,
  csvContent: string
): string {
  const source = `${csvType}|${fileName.trim()}|${csvContent}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < source.length; i += 1) {
    const c = source.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 255);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `csv_${part1}${part2}`;
}

function generateAttemptId(): string {
  const timePart = Date.now().toString(36);
  const randPart = Math.floor(Math.random() * 0xffffffff)
    .toString(36)
    .padStart(6, '0');
  return `att_${timePart}_${randPart}`;
}

export function makeCourseProgressDocId(courseId: string, lessonId: string): string {
  const safeCourse = courseId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 56);
  const safeLesson = lessonId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 56);
  return `${safeCourse}__${safeLesson}`.slice(0, 128);
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(errInfo.error);
}

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function subscribeAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogleWebPopup(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signInWithGoogleIdToken(idToken: string): Promise<User> {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  await ensureUserProfile(result.user);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function ensureUserProfile(user: User): Promise<void> {
  if (!user.emailVerified) {
    throw new Error('Please use a Google account with a verified email address.');
  }

  const uid = assertValidId(user.uid, 'User ID');
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'info');

  const safeName = clampString(
    user.displayName || (user.email ? user.email.split('@')[0] : 'Student'),
    LIMITS.DISPLAY_NAME_MAX,
    'Student'
  );
  const safePhoto = sanitizePhotoUrl(user.photoURL);
  const safeEmail = clampString(user.email || '', LIMITS.EMAIL_MAX, '');

  const snap = await getDoc(userRef).catch((err) =>
    handleFirestoreError(err, OperationType.GET, userPath)
  );

  if (!snap.exists()) {
    await setDoc(userRef, {
      uid,
      displayName: safeName,
      photoUrl: safePhoto,
      totalQuizzes: 0,
      averageScore: 0,
      bestScore: 0,
      savedCsvCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch((err) => handleFirestoreError(err, OperationType.CREATE, userPath));
  } else {
    const existing = snap.data() as Partial<UserProfileRecord>;
    if (existing.displayName !== safeName || (existing.photoUrl || '') !== safePhoto) {
      await updateDoc(userRef, {
        displayName: safeName,
        photoUrl: safePhoto,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, userPath));
    }
  }

  if (safeEmail.length >= 3) {
    const privSnap = await getDoc(privateRef).catch((err) =>
      handleFirestoreError(err, OperationType.GET, privatePath)
    );
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.CREATE, privatePath));
    } else if (privSnap.data()?.email !== safeEmail) {
      await updateDoc(privateRef, {
        email: safeEmail,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, privatePath));
    }
  }
}

export interface UserCloudCallbacks {
  onProfile: (profile: UserProfileRecord | null) => void;
  onCsvs: (decks: SavedDeck[]) => void;
  onAttempts: (attempts: QuizAttemptRecord[]) => void;
  onCompletedLessons: (lessonIds: string[]) => void;
  onError: (message: string) => void;
}

export function subscribeUserCloudData(uid: string, cb: UserCloudCallbacks): () => void {
  const safeUid = assertValidId(uid, 'User ID');

  const unsubProfile = onSnapshot(
    doc(db, 'users', safeUid),
    (snap) => {
      cb.onProfile(snap.exists() ? (snap.data() as UserProfileRecord) : null);
    },
    (err) => cb.onError(err.message)
  );

  const unsubCsvs = onSnapshot(
    query(collection(db, 'users', safeUid, 'savedCsvs'), where('ownerId', '==', safeUid), limit(100)),
    (snap) => {
      const items: SavedDeck[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        items.push({
          id: docSnap.id,
          ownerId: safeUid,
          title: typeof d.title === 'string' ? d.title : 'Study Deck',
          fileName: typeof d.fileName === 'string' ? d.fileName : 'deck.csv',
          csvType: d.csvType === 'flashcards' ? 'flashcards' : 'quiz',
          itemCount: typeof d.itemCount === 'number' ? d.itemCount : 0,
          fileSizeBytes: typeof d.fileSizeBytes === 'number' ? d.fileSizeBytes : 0,
          csvContent: typeof d.csvContent === 'string' ? d.csvContent : '',
          attemptCount: typeof d.attemptCount === 'number' ? d.attemptCount : 0,
          bestPercentage: typeof d.bestPercentage === 'number' ? d.bestPercentage : 0,
          lastScorePercentage: typeof d.lastScorePercentage === 'number' ? d.lastScorePercentage : 0,
          updatedAtMs: timestampToMs(d.updatedAt),
          source: 'cloud',
        });
      });
      items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      cb.onCsvs(items);
    },
    (err) => cb.onError(err.message)
  );

  const unsubAttempts = onSnapshot(
    query(
      collection(db, 'users', safeUid, 'quizAttempts'),
      where('ownerId', '==', safeUid),
      limit(100)
    ),
    (snap) => {
      const items: QuizAttemptRecord[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        items.push({
          id: docSnap.id,
          ownerId: safeUid,
          savedCsvId: typeof d.savedCsvId === 'string' ? d.savedCsvId : undefined,
          quizTitle: typeof d.quizTitle === 'string' ? d.quizTitle : 'Quiz',
          fileName: typeof d.fileName === 'string' ? d.fileName : 'quiz.csv',
          totalQuestions: typeof d.totalQuestions === 'number' ? d.totalQuestions : 0,
          correctCount: typeof d.correctCount === 'number' ? d.correctCount : 0,
          incorrectCount: typeof d.incorrectCount === 'number' ? d.incorrectCount : 0,
          unansweredCount: typeof d.unansweredCount === 'number' ? d.unansweredCount : 0,
          percentage: typeof d.percentage === 'number' ? d.percentage : 0,
          elapsedMs: typeof d.elapsedMs === 'number' ? d.elapsedMs : 0,
          avgMs: typeof d.avgMs === 'number' ? d.avgMs : 0,
          createdAtMs: timestampToMs(d.createdAt),
        });
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      cb.onAttempts(items);
    },
    (err) => cb.onError(err.message)
  );

  const unsubProgress = onSnapshot(
    query(
      collection(db, 'users', safeUid, 'courseProgress'),
      where('ownerId', '==', safeUid),
      limit(500)
    ),
    (snap) => {
      const done: string[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        if (d.completed === true && typeof d.lessonId === 'string') {
          done.push(d.lessonId);
        }
      });
      cb.onCompletedLessons(done);
    },
    (err) => cb.onError(err.message)
  );

  return () => {
    unsubProfile();
    unsubCsvs();
    unsubAttempts();
    unsubProgress();
  };
}

export async function saveCsvFileToCloud(params: {
  title: string;
  fileName: string;
  csvType: 'quiz' | 'flashcards';
  itemCount: number;
  csvContent: string;
}): Promise<{ id: string; alreadyExisted: boolean }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with a verified Google account to save CSVs to the cloud.');
  }
  const uid = assertValidId(user.uid, 'User ID');
  const csvContent = params.csvContent.replace(UNSAFE_MULTILINE_RE, '').trim();
  const byteSize = Math.max(1, utf8ByteLength(csvContent));
  if (csvContent.length < LIMITS.CSV_CONTENT_MIN || byteSize > LIMITS.FILE_SIZE_MAX) {
    throw new Error('CSV size must be between 5 bytes and 250 KB.');
  }
  const safeFileName = sanitizeFileName(params.fileName);
  const safeTitle = sanitizeTitle(params.title, safeFileName);
  const safeItemCount = Math.min(LIMITS.MAX_ITEMS, Math.max(1, Math.round(params.itemCount)));
  const csvId = computeCsvDocId(params.csvType, safeFileName, csvContent);

  const csvRef = doc(db, 'users', uid, 'savedCsvs', csvId);
  const userRef = doc(db, 'users', uid);

  const existing = await getDoc(csvRef);
  if (existing.exists()) {
    return { id: csvId, alreadyExisted: true };
  }

  const userSnap = await getDoc(userRef);
  const currentCount = userSnap.exists()
    ? Math.max(0, Math.round(Number(userSnap.data()?.savedCsvCount || 0)))
    : 0;

  const batch = writeBatch(db);
  batch.set(csvRef, {
    ownerId: uid,
    title: safeTitle,
    fileName: safeFileName,
    csvType: params.csvType,
    itemCount: safeItemCount,
    fileSizeBytes: byteSize,
    csvContent,
    attemptCount: 0,
    bestPercentage: 0,
    lastScorePercentage: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(userRef, {
    savedCsvCount: currentCount + 1,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return { id: csvId, alreadyExisted: false };
}

export async function renameSavedCsvInCloud(csvId: string, newTitle: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in required.');
  const uid = assertValidId(user.uid, 'User ID');
  const safeCsvId = assertValidId(csvId, 'CSV ID');
  const safeTitle = clampString(newTitle, LIMITS.TITLE_MAX, 'Study Deck');
  await updateDoc(doc(db, 'users', uid, 'savedCsvs', safeCsvId), {
    title: safeTitle,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteSavedCsvInCloud(csvId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in required.');
  const uid = assertValidId(user.uid, 'User ID');
  const safeCsvId = assertValidId(csvId, 'CSV ID');
  const csvRef = doc(db, 'users', uid, 'savedCsvs', safeCsvId);
  const userRef = doc(db, 'users', uid);

  const userSnap = await getDoc(userRef);
  const prevCount = userSnap.exists()
    ? Math.max(0, Math.round(Number(userSnap.data()?.savedCsvCount || 0)))
    : 0;

  const batch = writeBatch(db);
  batch.delete(csvRef);
  batch.update(userRef, {
    savedCsvCount: Math.max(0, prevCount - 1),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

export async function recordQuizAttemptInCloud(params: {
  savedCsvId?: string;
  quizTitle: string;
  fileName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  elapsedMs: number;
  csvContent: string;
  itemCount: number;
}): Promise<{ attemptId: string; savedCsvId: string }> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with a verified Google account to sync quiz scores.');
  }
  const uid = assertValidId(user.uid, 'User ID');
  const safeFileName = sanitizeFileName(params.fileName);
  const safeQuizTitle = sanitizeTitle(params.quizTitle, safeFileName);
  const totalQuestions = Math.min(LIMITS.MAX_ITEMS, Math.max(1, Math.round(params.totalQuestions)));
  const correctCount = Math.min(totalQuestions, Math.max(0, Math.round(params.correctCount)));
  const incorrectCount = Math.min(
    totalQuestions - correctCount,
    Math.max(0, Math.round(params.incorrectCount))
  );
  const unansweredCount = totalQuestions - correctCount - incorrectCount;
  const percentage = Math.min(100, Math.max(0, Math.round(params.percentage)));
  const elapsedMs = Math.min(86_400_000, Math.max(0, Math.round(params.elapsedMs)));
  const avgMs = Math.round(elapsedMs / totalQuestions);

  let targetCsvId = params.savedCsvId && DOC_ID_RE.test(params.savedCsvId) ? params.savedCsvId : '';
  if (targetCsvId) {
    const check = await getDoc(doc(db, 'users', uid, 'savedCsvs', targetCsvId));
    if (!check.exists()) targetCsvId = '';
  }
  if (!targetCsvId) {
    const saved = await saveCsvFileToCloud({
      title: safeQuizTitle,
      fileName: safeFileName,
      csvType: 'quiz',
      itemCount: params.itemCount || totalQuestions,
      csvContent: params.csvContent,
    });
    targetCsvId = saved.id;
  }

  const attemptId = generateAttemptId();
  const attemptRef = doc(db, 'users', uid, 'quizAttempts', attemptId);
  const csvRef = doc(db, 'users', uid, 'savedCsvs', targetCsvId);
  const userRef = doc(db, 'users', uid);

  const [userSnap, csvSnap] = await Promise.all([getDoc(userRef), getDoc(csvRef)]);
  const uData = (userSnap.exists() ? userSnap.data() : {}) as Partial<UserProfileRecord>;
  const cData = (csvSnap.exists() ? csvSnap.data() : {}) as Partial<SavedDeck>;

  const prevTotal = Math.max(0, Math.round(Number(uData.totalQuizzes || 0)));
  const prevAvg = Math.min(100, Math.max(0, Number(uData.averageScore || 0)));
  const prevBest = Math.min(100, Math.max(0, Number(uData.bestScore || 0)));
  const newTotal = prevTotal + 1;
  const newAvg = Math.round(((prevAvg * prevTotal + percentage) / newTotal) * 10) / 10;
  const newBest = Math.max(prevBest, percentage);

  const prevCsvAttempts = Math.max(0, Math.round(Number(cData.attemptCount || 0)));
  const prevCsvBest = Math.min(100, Math.max(0, Number(cData.bestPercentage || 0)));

  const batch = writeBatch(db);
  batch.set(attemptRef, {
    ownerId: uid,
    savedCsvId: targetCsvId,
    quizTitle: safeQuizTitle,
    fileName: safeFileName,
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    percentage,
    elapsedMs,
    avgMs,
    createdAt: serverTimestamp(),
  });
  batch.update(csvRef, {
    attemptCount: prevCsvAttempts + 1,
    bestPercentage: Math.max(prevCsvBest, percentage),
    lastScorePercentage: percentage,
    updatedAt: serverTimestamp(),
  });
  batch.update(userRef, {
    totalQuizzes: newTotal,
    averageScore: newAvg,
    bestScore: newBest,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return { attemptId, savedCsvId: targetCsvId };
}

export async function deleteQuizAttemptInCloud(attemptId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) throw new Error('Sign in required.');
  const uid = assertValidId(user.uid, 'User ID');
  const safeAttemptId = assertValidId(attemptId, 'Attempt ID');

  await deleteDoc(doc(db, 'users', uid, 'quizAttempts', safeAttemptId));
  const remainingSnap = await getDocs(
    query(collection(db, 'users', uid, 'quizAttempts'), where('ownerId', '==', uid), limit(100))
  );
  let count = 0;
  let sum = 0;
  let best = 0;
  remainingSnap.forEach((docSnap) => {
    const pct = Number(docSnap.data()?.percentage || 0);
    count += 1;
    sum += pct;
    if (pct > best) best = pct;
  });
  await updateDoc(doc(db, 'users', uid), {
    totalQuizzes: count,
    averageScore: count > 0 ? Math.round((sum / count) * 10) / 10 : 0,
    bestScore: best,
    updatedAt: serverTimestamp(),
  });
}

export async function listPublicCsvLibrary(): Promise<CsvLibraryEntry[]> {
  const snap = await getDocs(
    query(collection(db, 'csvLibrary'), where('isPublic', '==', true), limit(50))
  );
  const items: CsvLibraryEntry[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as Record<string, unknown>;
    items.push({
      id: docSnap.id,
      title: typeof d.title === 'string' ? d.title : 'Shared Deck',
      fileName: typeof d.fileName === 'string' ? d.fileName : 'shared.csv',
      description: typeof d.description === 'string' ? d.description : '',
      csvType: d.csvType === 'flashcards' ? 'flashcards' : 'quiz',
      itemCount: typeof d.itemCount === 'number' ? d.itemCount : 0,
      fileSizeBytes: typeof d.fileSizeBytes === 'number' ? d.fileSizeBytes : 0,
      csvContent: typeof d.csvContent === 'string' ? d.csvContent : '',
      isPublic: Boolean(d.isPublic),
    });
  });
  return items;
}

function parseTestsSafe(raw: unknown): LessonTestCase[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x === 'object' && Array.isArray(x.args))
      : [];
  } catch {
    return [];
  }
}

export async function listPublishedCoursesFromCloud(): Promise<CodingCourse[]> {
  const snap = await getDocs(
    query(collection(db, 'courses'), where('published', '==', true), limit(50))
  );
  const courses: CodingCourse[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as Record<string, unknown>;
    courses.push({
      id: docSnap.id,
      title: typeof d.title === 'string' ? d.title : 'Untitled Course',
      description: typeof d.description === 'string' ? d.description : '',
      language: d.language === 'javascript' ? 'javascript' : 'python',
      emoji: typeof d.emoji === 'string' && d.emoji.trim() ? d.emoji : '🐍',
      lessonCount: typeof d.lessonCount === 'number' ? Math.max(0, Math.round(d.lessonCount)) : 0,
      lessons: [],
      isBuiltInSeed: false,
    });
  });
  return courses;
}

export async function getPublishedCourseLessonsFromCloud(
  courseId: string
): Promise<CourseLesson[]> {
  const safeId = assertValidId(courseId, 'Course ID');
  const snap = await getDocs(
    query(
      collection(db, 'courses', safeId, 'lessons'),
      where('coursePublished', '==', true),
      limit(200)
    )
  );
  const lessons: CourseLesson[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data() as Record<string, unknown>;
    lessons.push({
      id: docSnap.id,
      courseId: safeId,
      order: typeof d.order === 'number' ? Math.round(d.order) : 1,
      title: typeof d.title === 'string' ? d.title : 'Lesson',
      explanation: typeof d.explanation === 'string' ? d.explanation : '',
      exampleCode: typeof d.exampleCode === 'string' ? d.exampleCode : '',
      task: typeof d.task === 'string' ? d.task : '',
      starterCode: typeof d.starterCode === 'string' ? d.starterCode : '',
      functionName: typeof d.functionName === 'string' ? d.functionName : 'solve',
      tests: parseTestsSafe(d.testsJson),
      hint: typeof d.hint === 'string' ? d.hint : '',
      solution: typeof d.solution === 'string' ? d.solution : '',
      language: d.language === 'javascript' ? 'javascript' : 'python',
    });
  });
  lessons.sort((a, b) => a.order - b.order);
  return lessons;
}

export async function saveCourseLessonProgressInCloud(params: {
  courseId: string;
  lessonId: string;
  completed: boolean;
  lastCode?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Sign in with a verified Google account to sync lesson progress.');
  }
  const uid = assertValidId(user.uid, 'User ID');
  const safeCourseId = assertValidId(params.courseId, 'Course ID');
  const safeLessonId = assertValidId(params.lessonId, 'Lesson ID');
  const docId = makeCourseProgressDocId(safeCourseId, safeLessonId);
  const ref = doc(db, 'users', uid, 'courseProgress', docId);
  const existing = await getDoc(ref);
  const prevData = existing.exists() ? existing.data() : undefined;
  const prevAttempts = prevData
    ? Math.max(0, Math.round(Number(prevData.attempts || 0)))
    : 0;
  const resolvedLastCode =
    params.lastCode !== undefined
      ? params.lastCode
      : typeof prevData?.lastCode === 'string'
        ? prevData.lastCode
        : '';
  await setDoc(ref, {
    ownerId: uid,
    courseId: safeCourseId,
    lessonId: safeLessonId,
    completed: Boolean(params.completed),
    attempts: prevAttempts + 1,
    lastCode: resolvedLastCode.slice(0, 100_000),
    updatedAt: serverTimestamp(),
  });
}
