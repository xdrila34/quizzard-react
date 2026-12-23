import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '../i18n';
import { PROMPT_TEMPLATES, type PromptMode } from '../prompts';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage } from '../types';
import { Button } from './Button';

interface PromptModalProps {
  visible: boolean;
  lang: AppLanguage;
  onClose: () => void;
}

const MODES: { key: PromptMode; label: string }[] = [
  { key: 'quiz', label: 'Quiz CSV' },
  { key: 'flashcards', label: 'Flashcards' },
  { key: 'course', label: 'Course' },
];

export function PromptModal({ visible, lang, onClose }: PromptModalProps) {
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
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.title}>{t(lang, 'aiPrompt')}</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.closeBtn}>Close</Text>
          </Pressable>
        </View>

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

        <View style={styles.copyWrap}>
          <Button
            label={copied ? `✓ ${t(lang, 'copied')}` : t(lang, 'copyPrompt')}
            variant={copied ? 'success' : 'amber'}
            fullWidth
            onPress={() => void handleCopy()}
          />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.promptBox}>
            <Text style={styles.promptText} selectable>
              {promptText}
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: T.spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: T.borderHairline,
  },
  title: { color: T.textPrimary, fontSize: 18, fontWeight: '800' },
  closeBtn: { color: T.accentPrimary, fontSize: 14, fontWeight: '700' },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: T.spacing.lg,
    paddingTop: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 9,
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
  tabText: { color: T.textMuted, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: T.accentPrimary },
  copyWrap: { paddingHorizontal: T.spacing.lg, paddingVertical: 12 },
  scroll: { paddingHorizontal: T.spacing.lg, paddingBottom: 32 },
  promptBox: {
    backgroundColor: T.bgSurface,
    borderRadius: T.radius.lg,
    borderWidth: 1,
    borderColor: T.borderHairline,
    padding: 16,
  },
  promptText: {
    color: T.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
});
