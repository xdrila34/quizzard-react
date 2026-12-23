import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PromptModal } from './src/components/PromptModal';
import {
  ensureUserProfile,
  listPublicCsvLibrary,
  recordQuizAttemptInCloud,
  saveCourseLessonProgressInCloud,
  saveCsvFileToCloud,
  subscribeAuthState,
  subscribeUserCloudData,
  testFirestoreConnection,
} from './src/firebase';
import { t } from './src/i18n';
import { AccountScreen } from './src/screens/AccountScreen';
import { CoursesScreen } from './src/screens/CoursesScreen';
import { FlashcardsScreen } from './src/screens/FlashcardsScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { TutorialScreen } from './src/screens/TutorialScreen';
import {
  clearVaultHistory,
  deleteDeck,
  loadAttempts,
  loadCompletedLessons,
  loadDecks,
  loadLanguage,
  recordAttempt,
  saveLanguage,
  toggleLessonCompleted,
  upsertDeck,
} from './src/storage';
import { DarkThemeTokens as T } from './src/theme';
import type {
  AppLanguage,
  CloudSnapshot,
  CsvLibraryEntry,
  QuizAttemptRecord,
  SavedDeck,
} from './src/types';

const Tab = createBottomTabNavigator();

const QuizzardDarkNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: T.accentPrimary,
    background: T.bgCanvas,
    card: T.bgSurface,
    text: T.textPrimary,
    border: T.borderHairline,
    notification: T.amberBg,
  },
};

const EMPTY_CLOUD: CloudSnapshot = {
  authReady: false,
  isSignedIn: false,
  user: null,
  profile: null,
  savedCsvs: [],
  quizAttempts: [],
  completedLessons: [],
  lastError: null,
};

export default function App() {
  const [lang, setLang] = useState<AppLanguage>('en');
  const [cloud, setCloud] = useState<CloudSnapshot>(EMPTY_CLOUD);
  const [localDecks, setLocalDecks] = useState<SavedDeck[]>([]);
  const [localAttempts, setLocalAttempts] = useState<QuizAttemptRecord[]>([]);
  const [localCompletedLessons, setLocalCompletedLessons] = useState<string[]>([]);
  const [libraryEntries, setLibraryEntries] = useState<CsvLibraryEntry[]>([]);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [sampleQuizTrigger, setSampleQuizTrigger] = useState(0);
  const [sampleCardsTrigger, setSampleCardsTrigger] = useState(0);
  const [launchDeckRequest, setLaunchDeckRequest] = useState<{
    deck: SavedDeck;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    void (async () => {
      const [savedLang, savedDecks, savedAttempts, savedLessons] = await Promise.all([
        loadLanguage(),
        loadDecks(),
        loadAttempts(),
        loadCompletedLessons(),
      ]);
      setLang(savedLang);
      setLocalDecks(savedDecks);
      setLocalAttempts(savedAttempts);
      setLocalCompletedLessons(savedLessons);
    })();
    void listPublicCsvLibrary()
      .then((entries) => setLibraryEntries(entries))
      .catch(() => setLibraryEntries([]));
  }, []);

  useEffect(() => {
    let unsubData: (() => void) | null = null;
    const unsubAuth = subscribeAuthState((fbUser) => {
      if (unsubData) {
        unsubData();
        unsubData = null;
      }
      if (!fbUser) {
        setCloud({ ...EMPTY_CLOUD, authReady: true });
        return;
      }
      const userInfo = {
        uid: fbUser.uid,
        displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Student',
        email: fbUser.email || '',
        emailVerified: fbUser.emailVerified,
        photoUrl: fbUser.photoURL || '',
      };
      setCloud((prev) => ({
        ...prev,
        authReady: true,
        isSignedIn: true,
        user: userInfo,
        lastError: null,
      }));
      void ensureUserProfile(fbUser)
        .then(() => {
          unsubData = subscribeUserCloudData(fbUser.uid, {
            onProfile: (profile) => setCloud((prev) => ({ ...prev, profile })),
            onCsvs: (savedCsvs) => setCloud((prev) => ({ ...prev, savedCsvs })),
            onAttempts: (quizAttempts) => setCloud((prev) => ({ ...prev, quizAttempts })),
            onCompletedLessons: (completedLessons) =>
              setCloud((prev) => ({ ...prev, completedLessons })),
            onError: (msg) => setCloud((prev) => ({ ...prev, lastError: msg })),
          });
        })
        .catch((err) => {
          setCloud((prev) => ({
            ...prev,
            lastError: err instanceof Error ? err.message : 'Account sync error.',
          }));
        });
    });

    return () => {
      unsubAuth();
      if (unsubData) unsubData();
    };
  }, []);

  const handleToggleLang = useCallback(() => {
    setLang((prev) => {
      const next: AppLanguage = prev === 'en' ? 'sq' : 'en';
      void saveLanguage(next);
      return next;
    });
  }, []);

  const handleSaveDeck = useCallback(
    async (params: {
      title: string;
      fileName: string;
      csvType: 'quiz' | 'flashcards';
      itemCount: number;
      csvContent: string;
    }): Promise<string | null> => {
      if (cloud.isSignedIn && cloud.user?.emailVerified) {
        try {
          const saved = await saveCsvFileToCloud(params);
          return saved.id;
        } catch {
          // Fall back to local storage if cloud save fails
        }
      }
      const localId = `${params.csvType}-${params.fileName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      const localDeck: SavedDeck = {
        id: localId,
        title: params.title,
        fileName: params.fileName,
        csvType: params.csvType,
        itemCount: params.itemCount,
        fileSizeBytes: params.csvContent.length,
        csvContent: params.csvContent,
        attemptCount: 0,
        bestPercentage: 0,
        lastScorePercentage: 0,
        updatedAtMs: Date.now(),
        source: 'local',
      };
      const next = await upsertDeck(localDeck);
      setLocalDecks(next);
      return localId;
    },
    [cloud.isSignedIn, cloud.user?.emailVerified]
  );

  const handleRecordAttempt = useCallback(
    async (params: {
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
    }) => {
      if (cloud.isSignedIn && cloud.user?.emailVerified) {
        try {
          await recordQuizAttemptInCloud(params);
          return;
        } catch {
          // Fall back to local attempt tracking
        }
      }
      const nextAttempts = await recordAttempt({
        id: `att_${Date.now()}`,
        savedCsvId: params.savedCsvId,
        quizTitle: params.quizTitle,
        fileName: params.fileName,
        totalQuestions: params.totalQuestions,
        correctCount: params.correctCount,
        incorrectCount: params.incorrectCount,
        unansweredCount: params.unansweredCount,
        percentage: params.percentage,
        elapsedMs: params.elapsedMs,
        avgMs: Math.round(params.elapsedMs / Math.max(1, params.totalQuestions)),
        createdAtMs: Date.now(),
      });
      setLocalAttempts(nextAttempts);
    },
    [cloud.isSignedIn, cloud.user?.emailVerified]
  );

  const handleToggleLessonCompleted = useCallback(
    async (courseId: string, lessonId: string) => {
      if (cloud.isSignedIn && cloud.user?.emailVerified) {
        const currentlyDone = cloud.completedLessons.includes(lessonId);
        try {
          await saveCourseLessonProgressInCloud({
            courseId,
            lessonId,
            completed: !currentlyDone,
          });
          return;
        } catch {
          // Fall back to local progress toggle
        }
      }
      const next = await toggleLessonCompleted(lessonId);
      setLocalCompletedLessons(next);
    },
    [cloud.isSignedIn, cloud.user?.emailVerified, cloud.completedLessons]
  );

  const activeDecks = cloud.isSignedIn ? cloud.savedCsvs : localDecks;
  const activeCompletedLessons = cloud.isSignedIn
    ? cloud.completedLessons
    : localCompletedLessons;
  const localBestScore =
    localAttempts.length > 0 ? Math.max(...localAttempts.map((a) => a.percentage)) : null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <NavigationContainer theme={QuizzardDarkNavTheme}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarActiveTintColor: T.accentPrimary,
            tabBarInactiveTintColor: T.textMuted,
            tabBarStyle: {
              backgroundColor: T.bgSurface,
              borderTopColor: T.borderHairline,
              borderTopWidth: 1,
              height: 62,
              paddingBottom: 8,
              paddingTop: 6,
            },
            tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
            tabBarIcon: ({ color, size }) => {
              let iconName: keyof typeof Ionicons.glyphMap = 'home';
              if (route.name === 'Home') iconName = 'home';
              else if (route.name === 'Tutorial') iconName = 'book';
              else if (route.name === 'Flashcards') iconName = 'layers';
              else if (route.name === 'Quiz') iconName = 'help-circle';
              else if (route.name === 'Courses') iconName = 'code-slash';
              else if (route.name === 'Account') iconName = 'person-circle';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
          })}
        >
          <Tab.Screen name="Home" options={{ tabBarLabel: t(lang, 'tabHome') }}>
            {({ navigation }) => (
              <HomeScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                cloud={cloud}
                localDeckCount={localDecks.length}
                localAttemptCount={localAttempts.length}
                localBestScore={localBestScore}
                completedLessonsCount={activeCompletedLessons.length}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onPressAccount={() => navigation.navigate('Account')}
                onGoTutorial={() => navigation.navigate('Tutorial')}
                onGoQuiz={(loadSample) => {
                  if (loadSample) setSampleQuizTrigger((n) => n + 1);
                  navigation.navigate('Quiz');
                }}
                onGoFlashcards={(loadSample) => {
                  if (loadSample) setSampleCardsTrigger((n) => n + 1);
                  navigation.navigate('Flashcards');
                }}
                onGoCourses={() => navigation.navigate('Courses')}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Tutorial" options={{ tabBarLabel: t(lang, 'tabTutorial') }}>
            {({ navigation }) => (
              <TutorialScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                user={cloud.user}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onPressAccount={() => navigation.navigate('Account')}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Flashcards" options={{ tabBarLabel: t(lang, 'tabFlashcards') }}>
            {({ navigation }) => (
              <FlashcardsScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                user={cloud.user}
                decks={activeDecks}
                libraryEntries={libraryEntries}
                launchDeckRequest={launchDeckRequest}
                autoLoadSampleTrigger={sampleCardsTrigger}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onPressAccount={() => navigation.navigate('Account')}
                onSaveDeck={handleSaveDeck}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Quiz" options={{ tabBarLabel: t(lang, 'tabQuiz') }}>
            {({ navigation }) => (
              <QuizScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                user={cloud.user}
                decks={activeDecks}
                libraryEntries={libraryEntries}
                launchDeckRequest={launchDeckRequest}
                autoLoadSampleTrigger={sampleQuizTrigger}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onPressAccount={() => navigation.navigate('Account')}
                onSaveDeck={handleSaveDeck}
                onRecordAttempt={handleRecordAttempt}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Courses" options={{ tabBarLabel: t(lang, 'tabCourses') }}>
            {({ navigation }) => (
              <CoursesScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                user={cloud.user}
                completedLessons={activeCompletedLessons}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onPressAccount={() => navigation.navigate('Account')}
                onToggleLessonCompleted={handleToggleLessonCompleted}
              />
            )}
          </Tab.Screen>

          <Tab.Screen name="Account" options={{ tabBarLabel: t(lang, 'tabAccount') }}>
            {({ navigation }) => (
              <AccountScreen
                lang={lang}
                onToggleLang={handleToggleLang}
                cloud={cloud}
                localDecks={localDecks}
                localAttempts={localAttempts}
                onOpenPrompt={() => setPromptModalOpen(true)}
                onLaunchDeck={(deck) => {
                  setLaunchDeckRequest({ deck, nonce: Date.now() });
                  navigation.navigate(deck.csvType === 'flashcards' ? 'Flashcards' : 'Quiz');
                }}
                onDeleteLocalDeck={async (deckId) => {
                  const next = await deleteDeck(deckId);
                  setLocalDecks(next);
                }}
                onClearLocalGuest={async () => {
                  await clearVaultHistory();
                  setLocalDecks([]);
                  setLocalAttempts([]);
                  setLocalCompletedLessons([]);
                }}
              />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>

      <PromptModal
        visible={promptModalOpen}
        lang={lang}
        onClose={() => setPromptModalOpen(false)}
      />
    </SafeAreaProvider>
  );
}
