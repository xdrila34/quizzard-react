import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppLanguage, QuizAttemptRecord, SavedDeck } from './types';

const KEYS = {
  LANG: '@quizzard/lang',
  DECKS: '@quizzard/decks',
  ATTEMPTS: '@quizzard/attempts',
  COMPLETED_LESSONS: '@quizzard/completed_lessons',
};

export async function loadLanguage(): Promise<AppLanguage> {
  try {
    const val = await AsyncStorage.getItem(KEYS.LANG);
    return val === 'sq' ? 'sq' : 'en';
  } catch {
    return 'en';
  }
}

export async function saveLanguage(lang: AppLanguage): Promise<void> {
  await AsyncStorage.setItem(KEYS.LANG, lang);
}

export async function loadDecks(): Promise<SavedDeck[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.DECKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function upsertDeck(deck: SavedDeck): Promise<SavedDeck[]> {
  const existing = await loadDecks();
  const idx = existing.findIndex((d) => d.id === deck.id);
  const next =
    idx >= 0
      ? existing.map((d, i) => (i === idx ? deck : d))
      : [deck, ...existing];
  await AsyncStorage.setItem(KEYS.DECKS, JSON.stringify(next.slice(0, 50)));
  return next.slice(0, 50);
}

export async function deleteDeck(deckId: string): Promise<SavedDeck[]> {
  const existing = await loadDecks();
  const next = existing.filter((d) => d.id !== deckId);
  await AsyncStorage.setItem(KEYS.DECKS, JSON.stringify(next));
  return next;
}

export async function loadAttempts(): Promise<QuizAttemptRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.ATTEMPTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function recordAttempt(attempt: QuizAttemptRecord): Promise<QuizAttemptRecord[]> {
  const existing = await loadAttempts();
  const next = [attempt, ...existing].slice(0, 100);
  await AsyncStorage.setItem(KEYS.ATTEMPTS, JSON.stringify(next));
  return next;
}

export async function loadCompletedLessons(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.COMPLETED_LESSONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleLessonCompleted(lessonId: string): Promise<string[]> {
  const existing = await loadCompletedLessons();
  const next = existing.includes(lessonId)
    ? existing.filter((id) => id !== lessonId)
    : [...existing, lessonId];
  await AsyncStorage.setItem(KEYS.COMPLETED_LESSONS, JSON.stringify(next));
  return next;
}

export async function clearVaultHistory(): Promise<void> {
  await AsyncStorage.multiRemove([KEYS.DECKS, KEYS.ATTEMPTS, KEYS.COMPLETED_LESSONS]);
}
