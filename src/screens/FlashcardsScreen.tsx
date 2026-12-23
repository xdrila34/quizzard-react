import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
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
import { SAMPLE_FLASHCARDS_CSV } from '../sampleData';
import { DarkThemeTokens as T } from '../theme';
import type {
  AppLanguage,
  CardStatus,
  CloudUserInfo,
  CsvLibraryEntry,
  FlashcardItem,
  SavedDeck,
} from '../types';
import { parseAndValidateFlashcardsCsv, shuffleArray } from '../validation';

interface FlashcardsScreenProps {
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
    csvType: 'flashcards';
    itemCount: number;
    csvContent: string;
  }) => Promise<string | null>;
}

type FlashPhase = 'setup' | 'study' | 'summary';

export function FlashcardsScreen({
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
}: FlashcardsScreenProps) {
  const [phase, setPhase] = useState<FlashPhase>('setup');
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [deckTitle, setDeckTitle] = useState('Sample Flashcards');
  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [statuses, setStatuses] = useState<CardStatus[]>([]);
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const flipAnim = useRef(new Animated.Value(0)).current;

  const startDeck = async (
    rawCsv: string,
    title: string,
    fileName: string,
    saveToVault: boolean
  ) => {
    const res = parseAndValidateFlashcardsCsv(rawCsv);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors([]);
    if (saveToVault) {
      await onSaveDeck({
        title,
        fileName,
        csvType: 'flashcards',
        itemCount: res.cards.length,
        csvContent: rawCsv,
      });
    }
    setDeckTitle(title);
    setCards(res.cards);
    setStatuses(new Array(res.cards.length).fill('unreviewed'));
    setIndex(0);
    setIsFlipped(false);
    setHintVisible(false);
    flipAnim.setValue(0);
    setPhase('study');
  };

  useEffect(() => {
    if (autoLoadSampleTrigger > 0) {
      void startDeck(
        SAMPLE_FLASHCARDS_CSV,
        'Sample Flashcards',
        'sample-flashcards.csv',
        false
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLoadSampleTrigger]);

  useEffect(() => {
    if (launchDeckRequest && launchDeckRequest.deck.csvType === 'flashcards') {
      const d = launchDeckRequest.deck;
      void startDeck(d.csvContent, d.title, d.fileName, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchDeckRequest?.nonce]);

  const flipCard = () => {
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.spring(flipAnim, {
      toValue: nextFlipped ? 180 : 0,
      friction: 8,
      tension: 12,
      useNativeDriver: true,
    }).start();
  };

  const resetFlip = () => {
    setIsFlipped(false);
    setHintVisible(false);
    flipAnim.setValue(0);
  };

  const markCard = (status: 'known' | 'again') => {
    const next = [...statuses];
    next[index] = status;
    setStatuses(next);
    void Haptics.notificationAsync(
      status === 'known'
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning
    );
    if (index + 1 < cards.length) {
      setIndex((i) => i + 1);
      resetFlip();
    } else {
      setPhase('summary');
    }
  };

  const handleShuffle = () => {
    setCards((prev) => shuffleArray(prev));
    setStatuses(new Array(cards.length).fill('unreviewed'));
    setIndex(0);
    resetFlip();
  };

  const handlePickFile = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['text/csv', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      const text = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      const title = asset.name.replace(/\.csv$/i, '').replace(/[-_]+/g, ' ');
      await startDeck(text, title, asset.name, true);
    } catch {
      setErrors(['Could not read the selected CSV file.']);
    }
  };

  const frontRotate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  });
  const backRotate = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  });

  if (phase === 'study' && cards[index]) {
    const card = cards[index];
    const progress = ((index + 1) / cards.length) * 100;

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.studyHeader}>
          <Pressable onPress={() => setPhase('setup')}>
            <Text style={styles.backLink}>← {t(lang, 'newDeck')}</Text>
          </Pressable>
          <Pressable onPress={handleShuffle}>
            <Text style={styles.shuffleLink}>{t(lang, 'shuffle')}</Text>
          </Pressable>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <ScrollView contentContainerStyle={styles.studyScroll}>
          <Text style={styles.counterText}>
            Card {index + 1} / {cards.length}
          </Text>

          <Pressable onPress={flipCard} style={styles.cardStage}>
            <Animated.View
              style={[
                styles.flipFace,
                styles.frontFace,
                { transform: [{ perspective: 1000 }, { rotateY: frontRotate }] },
              ]}
            >
              <Text style={styles.faceTag}>FRONT</Text>
              <Text style={styles.faceText}>{card.front}</Text>
              <Text style={styles.flipHint}>{t(lang, 'tapToFlip')}</Text>
            </Animated.View>

            <Animated.View
              style={[
                styles.flipFace,
                styles.backFace,
                { transform: [{ perspective: 1000 }, { rotateY: backRotate }] },
              ]}
            >
              <Text style={styles.faceTagBack}>BACK</Text>
              <Text style={styles.faceText}>{card.back}</Text>
              {card.explanation ? <Text style={styles.faceSub}>{card.explanation}</Text> : null}
            </Animated.View>
          </Pressable>

          {card.hint ? (
            <View style={{ gap: 8 }}>
              <Button
                label={hintVisible ? t(lang, 'hideHint') : t(lang, 'showHint')}
                variant="ghost"
                onPress={() => setHintVisible((v) => !v)}
              />
              {hintVisible ? (
                <Card highlight="amber">
                  <Text style={styles.hintBody}>{card.hint}</Text>
                </Card>
              ) : null}
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <Button
              label={t(lang, 'studyAgain')}
              variant="amber"
              onPress={() => markCard('again')}
              style={{ flex: 1 }}
            />
            <Button
              label={t(lang, 'knowIt')}
              variant="success"
              onPress={() => markCard('known')}
              style={{ flex: 1 }}
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (phase === 'summary') {
    const knownCount = statuses.filter((s) => s === 'known').length;
    const againCards = cards.filter((_, i) => statuses[i] === 'again');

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
          <Card highlight={againCards.length === 0 ? 'success' : 'plum'} style={styles.summaryCard}>
            <Text style={styles.scoreBig}>
              {knownCount} / {cards.length}
            </Text>
            <Text style={styles.summarySub}>
              {knownCount} known · {againCards.length} to study again
            </Text>
            <View style={styles.actionRow}>
              {againCards.length > 0 ? (
                <Button
                  label={`${t(lang, 'studyAgain')} (${againCards.length})`}
                  variant="amber"
                  onPress={() => {
                    setCards(againCards);
                    setStatuses(new Array(againCards.length).fill('unreviewed'));
                    setIndex(0);
                    resetFlip();
                    setPhase('study');
                  }}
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
        title={t(lang, 'flashcardsTitle')}
        subtitle={t(lang, 'flashcardsSubtitle')}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={{ gap: 10 }}>
          <Button label={t(lang, 'importCsv')} variant="primary" onPress={() => void handlePickFile()} />
          <Button
            label={t(lang, 'loadSampleCards')}
            variant="secondary"
            onPress={() =>
              void startDeck(
                SAMPLE_FLASHCARDS_CSV,
                'Sample Flashcards',
                'sample-flashcards.csv',
                false
              )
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
                placeholder="front,back,hint"
                placeholderTextColor={T.textMuted}
                style={styles.textArea}
              />
              <Button
                label="Load Flashcards"
                variant="amber"
                onPress={() =>
                  void startDeck(
                    pasteText,
                    `Pasted Deck (${new Date().toLocaleDateString()})`,
                    `cards-${Date.now()}.csv`,
                    true
                  )
                }
              />
            </View>
          ) : null}
        </Card>

        {errors.length > 0 ? (
          <Card highlight="error">
            {errors.slice(0, 6).map((err, i) => (
              <Text key={i} style={styles.errItem}>
                • {err}
              </Text>
            ))}
          </Card>
        ) : null}

        {decks.length > 0 ? (
          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionHeading}>
              {user ? `${t(lang, 'savedCsvs')} (Cloud)` : t(lang, 'savedCsvs')}
            </Text>
            {decks.map((deck) => (
              <Pressable
                key={deck.id}
                onPress={() => void startDeck(deck.csvContent, deck.title, deck.fileName, false)}
                style={styles.savedRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedTitle}>{deck.title}</Text>
                  <Text style={styles.savedMeta}>
                    {deck.itemCount} items · {deck.csvType.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.savedAction}>Study →</Text>
              </Pressable>
            ))}
          </Card>
        ) : null}

        {libraryEntries.length > 0 ? (
          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionHeading}>{t(lang, 'sharedLibrary')}</Text>
            {libraryEntries.map((entry) => (
              <Pressable
                key={entry.id}
                onPress={() => void startDeck(entry.csvContent, entry.title, entry.fileName, false)}
                style={styles.savedRow}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedTitle}>{entry.title}</Text>
                  <Text style={styles.savedMeta}>
                    {entry.itemCount} items · {entry.csvType.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.savedAction}>Study →</Text>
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
  studyScroll: { padding: T.spacing.lg, gap: 16, paddingBottom: 36 },
  studyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: T.spacing.lg,
    paddingVertical: 12,
  },
  backLink: { color: T.accentPrimary, fontSize: 14, fontWeight: '700' },
  shuffleLink: { color: T.amberSoftText, fontSize: 14, fontWeight: '700' },
  progressTrack: { height: 4, backgroundColor: T.bgSubtle, width: '100%' },
  progressFill: { height: 4, backgroundColor: T.accentPrimary },
  counterText: {
    color: T.textMuted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    textAlign: 'center',
  },
  cardStage: { height: 280, width: '100%' },
  flipFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: T.radius.xl,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    gap: 14,
  },
  frontFace: { backgroundColor: T.bgSurface, borderColor: T.accentPrimaryBorder },
  backFace: { backgroundColor: T.bgElevated, borderColor: T.successBorder },
  faceTag: { color: T.accentPrimary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  faceTagBack: { color: T.successText, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  faceText: { color: T.textPrimary, fontSize: 20, fontWeight: '700', lineHeight: 28, textAlign: 'center' },
  faceSub: { color: T.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  flipHint: { color: T.textMuted, fontSize: 12, position: 'absolute', bottom: 18 },
  hintBody: { color: T.amberSoftText, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: 10 },
  summaryCard: { alignItems: 'center', gap: 10 },
  scoreBig: { color: T.textPrimary, fontSize: 38, fontWeight: '800', fontVariant: ['tabular-nums'] },
  summarySub: { color: T.textSecondary, fontSize: 14 },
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
