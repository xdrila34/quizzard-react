import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandHeader } from '../components/BrandHeader';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { t } from '../i18n';
import { PROMPT_TEMPLATES, type PromptMode } from '../prompts';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage, CloudUserInfo } from '../types';

interface TutorialScreenProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  user: CloudUserInfo | null;
  onOpenPrompt: () => void;
  onPressAccount: () => void;
}

const MODES: { key: PromptMode; label: string }[] = [
  { key: 'quiz', label: 'Quiz CSV' },
  { key: 'flashcards', label: 'Flashcards' },
  { key: 'course', label: 'Course' },
];

export function TutorialScreen({
  lang,
  onToggleLang,
  user,
  onOpenPrompt,
  onPressAccount,
}: TutorialScreenProps) {
  const [mode, setMode] = useState<PromptMode>('quiz');
  const [copied, setCopied] = useState(false);

  const promptText = PROMPT_TEMPLATES[mode][lang];

  const handleCopy = async () => {
    await Clipboard.setStringAsync(promptText);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        lang={lang}
        onToggleLang={onToggleLang}
        user={user}
        onOpenPrompt={onOpenPrompt}
        onPressAccount={onPressAccount}
        title={t(lang, 'tutorialTitle')}
        subtitle={t(lang, 'tutorialSubtitle')}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card highlight="plum" style={{ gap: 8 }}>
          <Text style={styles.stepTitle}>1. Copy the QUIZZARD AI Prompt</Text>
          <Text style={styles.stepBody}>
            Choose Quiz, Flashcards, or Coding Course below and copy the exact prompt in English or Albanian.
          </Text>
          <Text style={styles.stepTitle}>2. Generate Your CSV from Lecture Slides</Text>
          <Text style={styles.stepBody}>
            Paste the prompt along with your PDF, PPTX, or lecture notes into your favorite AI tool to receive a UTF-8 `.csv` file.
          </Text>
          <Text style={styles.stepTitle}>3. Study & Sync Across Web + Mobile</Text>
          <Text style={styles.stepBody}>
            Import your CSV in Quiz or Flashcards. Sign in with the same Google account as quizzard.study to sync scores, saved CSVs, and course progress automatically.
          </Text>
        </Card>

        <View style={styles.tabsRow}>
          {MODES.map((m) => (
            <Pressable
              key={m.key}
              onPress={() => {
                setMode(m.key);
                setCopied(false);
              }}
              style={[styles.tabBtn, mode === m.key && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, mode === m.key && styles.tabTextActive]}>
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Button
          label={copied ? `✓ ${t(lang, 'copied')}` : t(lang, 'copyPrompt')}
          variant={copied ? 'success' : 'amber'}
          fullWidth
          onPress={() => void handleCopy()}
        />

        <Card>
          <Text style={styles.promptText} selectable>
            {promptText}
          </Text>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  scroll: { padding: T.spacing.lg, gap: 14, paddingBottom: 32 },
  stepTitle: { color: T.textPrimary, fontSize: 14, fontWeight: '800', marginTop: 4 },
  stepBody: { color: T.textSecondary, fontSize: 13, lineHeight: 19 },
  tabsRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: T.radius.md,
    backgroundColor: T.bgSurface,
    borderWidth: 1,
    borderColor: T.borderHairline,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: T.accentPrimarySoft,
    borderColor: T.accentPrimary,
  },
  tabText: { color: T.textMuted, fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: T.accentPrimary },
  promptText: {
    color: T.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
});
