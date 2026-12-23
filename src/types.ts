export type AppLanguage = 'en' | 'sq';

export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface QuizOption {
  key: OptionKey;
  text: string;
}

export interface QuizQuestion {
  id: number;
  rowNumber: number;
  question: string;
  options: QuizOption[];
  correctAnswer: OptionKey;
  explanation: string;
}

export interface FlashcardItem {
  id: number;
  rowNumber: number;
  front: string;
  back: string;
  hint: string;
  explanation: string;
}

export type CardStatus = 'unreviewed' | 'known' | 'again';

export interface ParsedCsvRow {
  lineNumber: number;
  fields: string[];
}

export interface SavedDeck {
  id: string;
  ownerId?: string;
  title: string;
  fileName: string;
  csvType: 'quiz' | 'flashcards';
  itemCount: number;
  fileSizeBytes: number;
  csvContent: string;
  attemptCount: number;
  bestPercentage: number;
  lastScorePercentage: number;
  updatedAtMs: number;
  source?: 'cloud' | 'local';
}

export interface CsvLibraryEntry {
  id: string;
  title: string;
  fileName: string;
  description: string;
  csvType: 'quiz' | 'flashcards';
  itemCount: number;
  fileSizeBytes: number;
  csvContent: string;
  isPublic: boolean;
}

export interface QuizAttemptRecord {
  id: string;
  ownerId?: string;
  savedCsvId?: string;
  quizTitle: string;
  fileName: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  elapsedMs: number;
  avgMs: number;
  createdAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  photoUrl: string;
  totalQuizzes: number;
  averageScore: number;
  bestScore: number;
  savedCsvCount: number;
}

export interface CloudUserInfo {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  photoUrl: string;
}

export interface CloudSnapshot {
  authReady: boolean;
  isSignedIn: boolean;
  user: CloudUserInfo | null;
  profile: UserProfileRecord | null;
  savedCsvs: SavedDeck[];
  quizAttempts: QuizAttemptRecord[];
  completedLessons: string[];
  lastError: string | null;
}

export type CourseLanguage = 'python' | 'javascript';

export interface LessonTestCase {
  args: unknown[];
  expected: unknown;
}

export interface CourseLesson {
  id: string;
  courseId: string;
  order: number;
  title: string;
  explanation: string;
  exampleCode: string;
  task: string;
  starterCode: string;
  functionName: string;
  tests: LessonTestCase[];
  hint: string;
  solution: string;
  language: CourseLanguage;
}

export interface CodingCourse {
  id: string;
  title: string;
  description: string;
  language: CourseLanguage;
  emoji: string;
  lessonCount: number;
  lessons: CourseLesson[];
  isBuiltInSeed?: boolean;
}
