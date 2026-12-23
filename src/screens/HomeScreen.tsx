import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../components/BrandHeader';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { StatTile } from '../components/StatTile';
import { t } from '../i18n';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage, CloudSnapshot } from '../types';

interface HomeScreenProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  cloud: CloudSnapshot;
  localDeckCount: number;
  localAttemptCount: number;
  localBestScore: number | null;
  completedLessonsCount: number;
  onOpenPrompt: () => void;
  onPressAccount: () => void;
  onGoTutorial: () => void;
  onGoQuiz: (loadSample?: boolean) => void;
  onGoFlashcards: (loadSample?: boolean) => void;
  onGoCourses: () => void;
}

export function HomeScreen({
  lang,
  onToggleLang,
  cloud,
  localDeckCount,
  localAttemptCount,
  localBestScore,
  completedLessonsCount,
  onOpenPrompt,
  onPressAccount,
  onGoTutorial,
  onGoQuiz,
  onGoFlashcards,
  onGoCourses,
}: HomeScreenProps) {
  const totalCsvs = cloud.isSignedIn
    ? cloud.profile?.savedCsvCount ?? cloud.savedCsvs.length
    : localDeckCount;
  const totalQuizzes = cloud.isSignedIn
    ? cloud.profile?.totalQuizzes ?? cloud.quizAttempts.length
    : localAttemptCount;
  const bestScoreVal = cloud.isSignedIn
    ? cloud.profile?.bestScore ?? 0
    : localBestScore ?? 0;
  const bestScoreLabel = totalQuizzes > 0 ? `${Math.round(bestScoreVal)}%` : '—';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        lang={lang}
        onToggleLang={onToggleLang}
        user={cloud.user}
        onOpenPrompt={onOpenPrompt}
        onPressAccount={onPressAccount}
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card highlight="plum" style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.heroTextCol}>
              <Text style={styles.kicker}>{t(lang, 'kicker')}</Text>
              <Text style={styles.heroTitle}>{t(lang, 'heroTitle')}</Text>
            </View>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.heroEmblem}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.heroSubtitle}>{t(lang, 'heroSubtitle')}</Text>
          <View style={styles.ctaRow}>
            <Button
              label={t(lang, 'startQuiz')}
              variant="primary"
              onPress={() => onGoQuiz(false)}
              style={styles.ctaFlex}
            />
            <Button
              label={t(lang, 'studyFlashcards')}
              variant="secondary"
              onPress={() => onGoFlashcards(false)}
              style={styles.ctaFlex}
            />
          </View>
          <Pressable onPress={onGoTutorial} style={styles.tutorialLinkWrap}>
            <Text style={styles.tutorialLink}>{t(lang, 'howToUse')} →</Text>
          </Pressable>
        </Card>

        <View style={styles.statusStrip}>
          <Text style={cloud.isSignedIn ? styles.statusCloud : styles.statusGuest}>
            {cloud.isSignedIn
              ? `● ${t(lang, 'cloudSynced')} · ${cloud.user?.displayName || cloud.user?.email}`
              : `○ ${t(lang, 'guestMode')}`}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <StatTile label={t(lang, 'savedCsvs')} value={totalCsvs} accent="plum" />
          <StatTile label={t(lang, 'quizzesTaken')} value={totalQuizzes} />
        </View>
        <View style={styles.statsRow}>
          <StatTile label={t(lang, 'bestScore')} value={bestScoreLabel} accent="success" />
          <StatTile label={t(lang, 'lessonsDone')} value={completedLessonsCount} accent="amber" />
        </View>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t(lang, 'sampleDecks')}</Text>
          <View style={styles.stackButtons}>
            <Button
              label={t(lang, 'loadSampleQuiz')}
              variant="secondary"
              fullWidth
              onPress={() => onGoQuiz(true)}
            />
            <Button
              label={t(lang, 'loadSampleCards')}
              variant="secondary"
              fullWidth
              onPress={() => onGoFlashcards(true)}
            />
            <Button
              label={`${t(lang, 'coursesTitle')} · Python & JS`}
              variant="secondary"
              fullWidth
              onPress={onGoCourses}
            />
            <Button
              label={t(lang, 'aiPrompt')}
              variant="amber"
              fullWidth
              onPress={onOpenPrompt}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  scroll: { padding: T.spacing.lg, gap: 14, paddingBottom: 32 },
  heroCard: { gap: 14 },
  heroRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroTextCol: { flex: 1 },
  heroEmblem: { width: 58, height: 58 },
  kicker: {
    color: T.amberSoftText,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  heroTitle: {
    color: T.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  heroSubtitle: { color: T.textSecondary, fontSize: 14, lineHeight: 21 },
  ctaRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  ctaFlex: { flex: 1 },
  tutorialLinkWrap: { alignSelf: 'flex-start', paddingTop: 2 },
  tutorialLink: { color: T.accentPrimary, fontSize: 13, fontWeight: '700' },
  statusStrip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: T.radius.md,
    backgroundColor: T.bgSurface,
    borderWidth: 1,
    borderColor: T.borderHairline,
  },
  statusCloud: { color: T.successText, fontSize: 12, fontWeight: '700' },
  statusGuest: { color: T.textMuted, fontSize: 12, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 10 },
  sectionCard: { gap: 12 },
  sectionTitle: { color: T.textPrimary, fontSize: 16, fontWeight: '700' },
  stackButtons: { gap: 10 },
});
