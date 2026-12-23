import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../components/BrandHeader';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { t } from '../i18n';
import { SAMPLE_QUIZ_CSV } from '../sampleData';
import { DarkThemeTokens as T } from '../theme';
import type {
  AppLanguage,
  CloudUserInfo,
  CsvLibraryEntry,
  OptionKey,
  QuizQuestion,
  SavedDeck,
} from '../types';
import { parseAndValidateQuizCsv, shuffleArray } from '../validation';

interface QuizScreenProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  user: CloudUserInfo | null;
  decks: SavedDeck[];
  libraryEntries: CsvLibraryEntry[];
  launchDeckRequest: { deck: SavedDeck; nonce: number } | null;
  autoLoadSampleTrigger: number;
  onOpenPrompt: () => void;
  onPressAccount: () => void;
  onSaveDeck: (deck: {
    title: string;
    fileName: string;
    csvType: 'quiz';
    itemCount: number;
    csvContent: string;
  }) => Promise<string | null>;
  onRecordAttempt: (attempt: {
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
  }) => Promise<void>;
}

type QuizPhase = 'setup' | 'active' | 'results';
type ReviewFilter = 'all' | 'correct' | 'incorrect';

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizScreen({
  lang,
  onToggleLang,
  user,
  decks,
  libraryEntries,
  launchDeckRequest,
  autoLoadSampleTrigger,
  onOpenPrompt,
  onPressAccount,
  onSaveDeck,
  onRecordAttempt,
}: QuizScreenProps) {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [deckTitle, setDeckTitle] = useState('Sample Quiz');
  const [fileName, setFileName] = useState('sample-quiz.csv');
  const [activeCsvId, setActiveCsvId] = useState<string | undefined>(undefined);
  const [activeRawCsv, setActiveRawCsv] = useState<string>(SAMPLE_QUIZ_CSV);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<(OptionKey | null)[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const startTimeRef = useRef<number>(Date.now());

  const startQuizFromCsv = async (
    rawCsv: string,
    title: string,
    sourceFile: string,
    saveToVault: boolean,
    existingCsvId?: string
  ) => {
    const result = parseAndValidateQuizCsv(rawCsv);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    let resolvedCsvId = existingCsvId;
    if (saveToVault) {
      const savedId = await onSaveDeck({
        title,
        fileName: sourceFile,
        csvType: 'quiz',
        itemCount: result.questions.length,
        csvContent: rawCsv,
      });
      if (savedId) resolvedCsvId = savedId;
    }
    const shuffled = shuffleArray(result.questions);
    setDeckTitle(title);
    setFileName(sourceFile);
    setActiveCsvId(resolvedCsvId);
    setActiveRawCsv(rawCsv);
    setQuestions(shuffled);
    setAnswers(new Array(shuffled.length).fill(null));
    setCurrentIndex(0);
    setElapsedMs(0);
    setFilter('all');
    startTimeRef.current = Date.now();
    setPhase('active');
  };

  useEffect(() => {
    if (autoLoadSampleTrigger > 0) {
      void startQuizFromCsv(SAMPLE_QUIZ_CSV, 'Sample General Quiz', 'sample-quiz.csv', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoadSampleTrigger]);

  useEffect(() => {
    if (launchDeckRequest && launchDeckRequest.deck.csvType === 'quiz') {
      const d = launchDeckRequest.deck;
      void startQuizFromCsv(d.csvContent, d.title, d.fileName, false, d.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchDeckRequest?.nonce]);

  useEffect(() => {
    if (phase !== 'active') return;
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 500);
    return () => clearInterval(timer);
  }, [phase]);

  const handlePickFile = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      if (!asset.name.toLowerCase().endsWith('.csv')) {
        setErrors(['Please select a .csv file.']);
        return;
      }
      const text = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const title = asset.name.replace(/\.csv$/i, '').replace(/[-_]+/g, ' ');
      await startQuizFromCsv(text, title, asset.name, true);
    } catch {
      setErrors(['Could not read the selected file. Make sure it is UTF-8 encoded.']);
    }
  };

  const handleSelectOption = (key: OptionKey) => {
    if (answers[currentIndex] !== null) return;
    const next = [...answers];
    next[currentIndex] = key;
    setAnswers(next);
    const isCorrect = key === questions[currentIndex].correctAnswer;
    void Haptics.notificationAsync(
      isCorrect
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error
    );
  };

  const handleFinish = async () => {
    const finalElapsed = Date.now() - startTimeRef.current;
    setElapsedMs(finalElapsed);
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    questions.forEach((q, idx) => {
      const chosen = answers[idx];
      if (chosen === null) unansweredCount += 1;
      else if (chosen === q.correctAnswer) correctCount += 1;
      else incorrectCount += 1;
    });
    const percentage =
      questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

    await onRecordAttempt({
      savedCsvId: activeCsvId,
      quizTitle: deckTitle,
      fileName,
      totalQuestions: questions.length,
      correctCount,
      incorrectCount,
      unansweredCount,
      percentage,
      elapsedMs: finalElapsed,
      csvContent: activeRawCsv,
      itemCount: questions.length,
    });
    setPhase('results');
  };

  const handleRetryMissed = () => {
    const missed = questions.filter((q, idx) => answers[idx] !== q.correctAnswer);
    if (missed.length === 0) return;
    const shuffled = shuffleArray(missed);
    setQuestions(shuffled);
    setAnswers(new Array(shuffled.length).fill(null));
    setCurrentIndex(0);
    setFilter('all');
    startTimeRef.current = Date.now();
    setElapsedMs(0);
    setPhase('active');
  };

  const quizDecks = decks.filter((d) => d.csvType === 'quiz');
  const sharedQuizzes = libraryEntries.filter((e) => e.csvType === 'quiz');

  if (phase === 'active' && questions[currentIndex]) {
    const q = questions[currentIndex];
    const selected = answers[currentIndex];
    const progress = ((currentIndex + 1) / questions.length) * 100;

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.activeHeader}>
          <Pressable onPress={() => setPhase('setup')}>
            <Text style={styles.backLink}>← {t(lang, 'newDeck')}</Text>
          </Pressable>
          <Text style={styles.timerBadge}>{formatElapsed(elapsedMs)}</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.counterText}>
            Question {currentIndex + 1} / {questions.length}
          </Text>
          <Card>
            <Text style={styles.questionText}>{q.question}</Text>
          </Card>

          <View style={styles.optionsList}>
            {q.options.map((opt) => {
              const isSelected = selected === opt.key;
              const isCorrect = opt.key === q.correctAnswer;
              let borderColor: string = T.borderStrong;
              let bgColor: string = T.bgSurface;
              if (selected !== null) {
                if (isCorrect) {
                  borderColor = T.successAccent;
                  bgColor = T.successSoftBg;
                } else if (isSelected && !isCorrect) {
                  borderColor = T.errorAccent;
                  bgColor = T.errorSoftBg;
                }
              }
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => handleSelectOption(opt.key)}
                  style={[styles.optionCard, { borderColor, backgroundColor: bgColor }]}
                >
                  <View style={styles.optionBadge}>
                    <Text style={styles.optionBadgeText}>{opt.key}</Text>
                  </View>
                  <Text style={styles.optionText}>{opt.text}</Text>
                </Pressable>
              );
            })}
          </View>

          {selected !== null && q.explanation ? (
            <Card highlight={selected === q.correctAnswer ? 'success' : 'error'}>
              <Text style={styles.expLabel}>{t(lang, 'explanation')}</Text>
              <Text style={styles.expBody}>{q.explanation}</Text>
            </Card>
          ) : null}

          <View style={styles.navRow}>
            <Button
              label={t(lang, 'prevQuestion')}
              variant="secondary"
              disabled={currentIndex === 0}
              onPress={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              style={{ flex: 1 }}
            />
            {currentIndex < questions.length - 1 ? (
              <Button
                label={t(lang, 'nextQuestion')}
                variant="primary"
                onPress={() => setCurrentIndex((i) => i + 1)}
                style={{ flex: 1 }}
              />
            ) : (
              <Button
                label={t(lang, 'finishQuiz')}
                variant="amber"
                onPress={() => void handleFinish()}
                style={{ flex: 1 }}
              />
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === 'results') {
    const correctCount = questions.reduce(
      (acc, q, idx) => acc + (answers[idx] === q.correctAnswer ? 1 : 0),
      0
    );
    const missedCount = questions.length - correctCount;
    const pct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

    const reviewItems = questions
      .map((q, idx) => ({ q, chosen: answers[idx], ok: answers[idx] === q.correctAnswer }))
      .filter((item) => (filter === 'all' ? true : filter === 'correct' ? item.ok : !item.ok));

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <BrandHeader
          lang={lang}
          onToggleLang={onToggleLang}
          user={user}
          onOpenPrompt={onOpenPrompt}
          onPressAccount={onPressAccount}
          title={deckTitle}
        />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card highlight={pct >= 70 ? 'success' : 'amber'} style={styles.summaryCard}>
            <Text style={styles.scoreBig}>{pct}%</Text>
            <Text style={styles.summarySub}>
              {correctCount} / {questions.length} correct · {formatElapsed(elapsedMs)}
              {user ? ' · Synced to cloud' : ''}
            </Text>
            <View style={styles.navRow}>
              {missedCount > 0 ? (
                <Button
                  label={`${t(lang, 'retryMissed')} (${missedCount})`}
                  variant="amber"
                  onPress={handleRetryMissed}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                label={t(lang, 'newDeck')}
                variant="secondary"
                onPress={() => setPhase('setup')}
                style={{ flex: 1 }}
              />
            </View>
          </Card>

          <View style={styles.filterRow}>
            {(['all', 'correct', 'incorrect'] as ReviewFilter[]).map((f) => (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterBtn, filter === f && styles.filterBtnActive]}
              >
                <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                  {f.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          {reviewItems.map(({ q, chosen, ok }) => (
            <Card key={q.id} highlight={ok ? 'success' : 'error'}>
              <Text style={styles.reviewQ}>{q.question}</Text>
              <Text style={styles.reviewMeta}>
                Your answer: {chosen ?? '—'} · Correct: {q.correctAnswer}
              </Text>
              {q.explanation ? <Text style={styles.expBody}>{q.explanation}</Text> : null}
            </Card>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        lang={lang}
        onToggleLang={onToggleLang}
        user={user}
        onOpenPrompt={onOpenPrompt}
        onPressAccount={onPressAccount}
        title={t(lang, 'quizTitle')}
        subtitle={t(lang, 'quizSubtitle')}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={{ gap: 10 }}>
          <Button label={t(lang, 'importCsv')} variant="primary" onPress={() => void handlePickFile()} />
          <Button
            label={t(lang, 'loadSampleQuiz')}
            variant="secondary"
            onPress={() =>
              void startQuizFromCsv(SAMPLE_QUIZ_CSV, 'Sample General Quiz', 'sample-quiz.csv', false)
            }
          />
          <Button
            label={t(lang, 'pasteCsv')}
            variant="ghost"
            onPress={() => setPasteOpen((v) => !v)}
          />
          {pasteOpen ? (
            <View style={{ gap: 10 }}>
              <TextInput
                multiline
                value={pasteText}
                onChangeText={setPasteText}
                placeholder="question,option_a,option_b,option_c,option_d,correct_answer,explanation"
                placeholderTextColor={T.textMuted}
                style={styles.textArea}
              />
              <Button
                label="Validate & Start Quiz"
                variant="amber"
                onPress={() =>
                  void startQuizFromCsv(
                    pasteText,
                    `Pasted Quiz (${new Date().toLocaleDateString()})`,
                    `pasted-${Date.now()}.csv`,
                    true
                  )
                }
              />
            </View>
          ) : null}
        </Card>

        {errors.length > 0 ? (
          <Card highlight="error">
            <Text style={styles.errTitle}>CSV Validation Error</Text>
            {errors.slice(0, 6).map((err, i) => (
              <Text key={i} style={styles.errItem}>
                • {err}
              </Text>
            ))}
          </Card>
        ) : null}

        {quizDecks.length > 0 ? (
          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionHeading}>
              {user ? `${t(lang, 'savedCsvs')} (Cloud)` : t(lang, 'savedCsvs')}
            </Text>
            {quizDecks.map((deck) => (
              <Pressable
                key={deck.id}
                onPress={() =>
                  void startQuizFromCsv(deck.csvContent, deck.title, deck.fileName, false, deck.id)
                }
                style={styles.savedRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedTitle}>{deck.title}</Text>
                  <Text style={styles.savedMeta}>
                    {deck.itemCount} questions · Best {Math.round(deck.bestPercentage)}%
                  </Text>
                </View>
                <Text style={styles.savedAction}>Start →</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}

        {sharedQuizzes.length > 0 ? (
          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionHeading}>{t(lang, 'sharedLibrary')}</Text>
            {sharedQuizzes.map((entry) => (
              <Pressable
                key={entry.id}
                onPress={() =>
                  void startQuizFromCsv(entry.csvContent, entry.title, entry.fileName, false)
                }
                style={styles.savedRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedTitle}>{entry.title}</Text>
                  <Text style={styles.savedMeta}>
                    {entry.itemCount} questions{entry.description ? ` · ${entry.description}` : ''}
                  </Text>
                </View>
                <Text style={styles.savedAction}>Play →</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  scroll: { padding: T.spacing.lg, gap: 14, paddingBottom: 32 },
  activeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: T.spacing.lg,
    paddingVertical: 12,
  },
  backLink: { color: T.accentPrimary, fontSize: 14, fontWeight: '700' },
  timerBadge: {
    color: T.amberSoftText,
    fontSize: 14,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: { height: 4, backgroundColor: T.bgSubtle, width: '100%' },
  progressFill: { height: 4, backgroundColor: T.accentPrimary },
  counterText: {
    color: T.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  questionText: { color: T.textPrimary, fontSize: 18, fontWeight: '700', lineHeight: 26 },
  optionsList: { gap: 10 },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: T.radius.md,
    borderWidth: 1.5,
  },
  optionBadge: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: T.bgSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBadgeText: { color: T.textPrimary, fontWeight: '800', fontSize: 13 },
  optionText: { flex: 1, color: T.textPrimary, fontSize: 15, lineHeight: 21 },
  expLabel: {
    color: T.textPrimary,
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  expBody: { color: T.textSecondary, fontSize: 14, lineHeight: 20 },
  navRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  summaryCard: { alignItems: 'center', gap: 8 },
  scoreBig: {
    color: T.textPrimary,
    fontSize: 44,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  summarySub: { color: T.textSecondary, fontSize: 14, marginBottom: 6, textAlign: 'center' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: T.radius.sm,
    backgroundColor: T.bgSurface,
    borderWidth: 1,
    borderColor: T.borderHairline,
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: T.accentPrimarySoft, borderColor: T.accentPrimary },
  filterText: { color: T.textMuted, fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: T.accentPrimary },
  reviewQ: { color: T.textPrimary, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  reviewMeta: { color: T.textSecondary, fontSize: 13, marginBottom: 4 },
  textArea: {
    minHeight: 110,
    backgroundColor: T.bgCanvas,
    borderColor: T.borderStrong,
    borderWidth: 1,
    borderRadius: T.radius.md,
    padding: 12,
    color: T.textPrimary,
    fontSize: 13,
    textAlignVertical: 'top',
  },
  errTitle: { color: T.errorText, fontWeight: '800', fontSize: 14, marginBottom: 6 },
  errItem: { color: T.errorText, fontSize: 13, lineHeight: 19 },
  sectionHeading: { color: T.textPrimary, fontSize: 15, fontWeight: '700' },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: T.radius.md,
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderHairline,
  },
  savedTitle: { color: T.textPrimary, fontSize: 14, fontWeight: '700' },
  savedMeta: { color: T.textMuted, fontSize: 12, marginTop: 2 },
  savedAction: { color: T.accentPrimary, fontSize: 13, fontWeight: '700' },
});
