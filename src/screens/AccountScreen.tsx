import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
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
import { StatTile } from '../components/StatTile';
import {
  deleteQuizAttemptInCloud,
  deleteSavedCsvInCloud,
  OAUTH_WEB_CLIENT_ID,
  renameSavedCsvInCloud,
  signInWithGoogleIdToken,
  signInWithGoogleWebPopup,
  signOutAccount,
} from '../firebase';
import { t } from '../i18n';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage, CloudSnapshot, QuizAttemptRecord, SavedDeck } from '../types';

WebBrowser.maybeCompleteAuthSession();

interface AccountScreenProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  cloud: CloudSnapshot;
  localDecks: SavedDeck[];
  localAttempts: QuizAttemptRecord[];
  onOpenPrompt: () => void;
  onLaunchDeck: (deck: SavedDeck) => void;
  onDeleteLocalDeck: (deckId: string) => Promise<void>;
  onClearLocalGuest: () => Promise<void>;
}

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function AccountScreen({
  lang,
  onToggleLang,
  cloud,
  localDecks,
  localAttempts,
  onOpenPrompt,
  onLaunchDeck,
  onDeleteLocalDeck,
  onClearLocalGuest,
}: AccountScreenProps) {
  const [activeTab, setActiveTab] = useState<'csvs' | 'scores'>('csvs');
  const [search, setSearch] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [renameTarget, setRenameTarget] = useState<SavedDeck | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || undefined;

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: OAUTH_WEB_CLIENT_ID || undefined,
    iosClientId,
    androidClientId,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (!idToken) {
        setAuthError('Google sign-in completed without an ID token.');
        return;
      }
      setAuthBusy(true);
      setAuthError(null);
      signInWithGoogleIdToken(idToken)
        .catch((err) => setAuthError(err instanceof Error ? err.message : 'Sign-in failed.'))
        .finally(() => setAuthBusy(false));
    } else if (response?.type === 'error') {
      setAuthError('Google sign-in was cancelled or failed.');
    }
  }, [response]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    if (Platform.OS === 'web') {
      setAuthBusy(true);
      try {
        await signInWithGoogleWebPopup();
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    if (Platform.OS === 'ios' && !iosClientId) {
      setAuthError(
        'Set EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID in mobile/.env to enable native iOS Google Sign-In.'
      );
      return;
    }
    if (Platform.OS === 'android' && !androidClientId) {
      setAuthError(
        'Set EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID in mobile/.env to enable native Android Google Sign-In.'
      );
      return;
    }

    if (!request) {
      setAuthError('Google Auth is still initializing. Please try again.');
      return;
    }
    await promptAsync();
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
    } finally {
      setAuthBusy(false);
    }
  };

  const handleConfirmRename = async () => {
    if (!renameTarget || !renameDraft.trim()) return;
    try {
      await renameSavedCsvInCloud(renameTarget.id, renameDraft.trim());
      setRenameTarget(null);
    } catch (err) {
      Alert.alert('Rename Failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleRetryAttempt = (attempt: QuizAttemptRecord) => {
    const matched = cloud.savedCsvs.find((d) => d.id === attempt.savedCsvId);
    if (!matched) {
      Alert.alert('CSV Unavailable', 'The original saved CSV for this attempt was removed.');
      return;
    }
    onLaunchDeck(matched);
  };

  if (!cloud.isSignedIn || !cloud.user) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <BrandHeader
          lang={lang}
          onToggleLang={onToggleLang}
          user={null}
          onOpenPrompt={onOpenPrompt}
        />
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card highlight="plum" style={{ gap: 12 }}>
            <Text style={styles.kicker}>{t(lang, 'accKicker')}</Text>
            <Text style={styles.signinTitle}>{t(lang, 'accSigninTitle')}</Text>
            <Text style={styles.signinDesc}>{t(lang, 'accSigninDesc')}</Text>

            <View style={styles.benefitBox}>
              <Text style={styles.benefitTitle}>{t(lang, 'accB1Title')}</Text>
              <Text style={styles.benefitDesc}>{t(lang, 'accB1Desc')}</Text>
            </View>
            <View style={styles.benefitBox}>
              <Text style={styles.benefitTitle}>{t(lang, 'accB2Title')}</Text>
              <Text style={styles.benefitDesc}>{t(lang, 'accB2Desc')}</Text>
            </View>
            <View style={styles.benefitBox}>
              <Text style={styles.benefitTitle}>{t(lang, 'accB3Title')}</Text>
              <Text style={styles.benefitDesc}>{t(lang, 'accB3Desc')}</Text>
            </View>

            {authError ? (
              <Card highlight="error">
                <Text style={styles.errorText}>{authError}</Text>
              </Card>
            ) : null}

            {authBusy ? (
              <ActivityIndicator color={T.accentPrimary} style={{ marginVertical: 10 }} />
            ) : (
              <Button
                label={t(lang, 'accGoogleBtn')}
                variant="primary"
                fullWidth
                onPress={() => void handleGoogleSignIn()}
              />
            )}
          </Card>

          <Card style={{ gap: 10 }}>
            <Text style={styles.sectionTitle}>
              {t(lang, 'guestMode')} ({localDecks.length} CSVs · {localAttempts.length} Scores)
            </Text>
            {localDecks.length === 0 ? (
              <Text style={styles.emptyText}>{t(lang, 'noDecks')}</Text>
            ) : (
              localDecks.map((deck) => (
                <View key={deck.id} style={styles.itemRow}>
                  <Pressable style={{ flex: 1 }} onPress={() => onLaunchDeck(deck)}>
                    <Text style={styles.itemTitle}>{deck.title}</Text>
                    <Text style={styles.itemMeta}>
                      {deck.csvType.toUpperCase()} · {deck.itemCount} items
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => void onDeleteLocalDeck(deck.id)}>
                    <Text style={styles.deleteText}>Remove</Text>
                  </Pressable>
                </View>
              ))
            )}
            {localDecks.length > 0 || localAttempts.length > 0 ? (
              <Button
                label={t(lang, 'clearVault')}
                variant="danger"
                fullWidth
                onPress={() =>
                  Alert.alert(t(lang, 'clearVault'), 'Delete all local guest decks and scores?', [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Clear', style: 'destructive', onPress: () => void onClearLocalGuest() },
                  ])
                }
              />
            ) : null}
          </Card>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const profile = cloud.profile;
  const filteredCsvs = cloud.savedCsvs.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.csvType.toLowerCase().includes(q)
    );
  });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        lang={lang}
        onToggleLang={onToggleLang}
        user={cloud.user}
        onOpenPrompt={onOpenPrompt}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card highlight="plum" style={{ gap: 12 }}>
          <View style={styles.profileRow}>
            {cloud.user.photoUrl ? (
              <Image source={{ uri: cloud.user.photoUrl }} style={styles.avatarLg} />
            ) : (
              <View style={styles.avatarLgFallback}>
                <Text style={styles.avatarLgText}>
                  {cloud.user.displayName[0]?.toUpperCase() || 'S'}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName}>{cloud.user.displayName}</Text>
              <Text style={styles.profileEmail}>{cloud.user.email}</Text>
              <Text style={styles.syncTag}>● {t(lang, 'cloudSynced')}</Text>
            </View>
            <Button
              label={t(lang, 'signOut')}
              variant="secondary"
              disabled={authBusy}
              onPress={() => void handleSignOut()}
            />
          </View>

          <View style={styles.statsRow}>
            <StatTile
              label={t(lang, 'quizzesTaken')}
              value={profile?.totalQuizzes ?? cloud.quizAttempts.length}
            />
            <StatTile
              label={t(lang, 'avgScore')}
              value={`${Math.round(profile?.averageScore ?? 0)}%`}
              accent="plum"
            />
          </View>
          <View style={styles.statsRow}>
            <StatTile
              label={t(lang, 'bestScore')}
              value={`${Math.round(profile?.bestScore ?? 0)}%`}
              accent="success"
            />
            <StatTile
              label={t(lang, 'savedCsvs')}
              value={profile?.savedCsvCount ?? cloud.savedCsvs.length}
              accent="amber"
            />
          </View>
        </Card>

        <View style={styles.tabsRow}>
          <Pressable
            onPress={() => setActiveTab('csvs')}
            style={[styles.tabBtn, activeTab === 'csvs' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'csvs' && styles.tabTextActive]}>
              {t(lang, 'accTabCsvs')} ({cloud.savedCsvs.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('scores')}
            style={[styles.tabBtn, activeTab === 'scores' && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === 'scores' && styles.tabTextActive]}>
              {t(lang, 'accTabScores')} ({cloud.quizAttempts.length})
            </Text>
          </Pressable>
        </View>

        {activeTab === 'csvs' ? (
          <Card style={{ gap: 10 }}>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t(lang, 'accSearchPh')}
              placeholderTextColor={T.textMuted}
              style={styles.searchInput}
            />
            {filteredCsvs.length === 0 ? (
              <Text style={styles.emptyText}>{t(lang, 'noDecks')}</Text>
            ) : (
              filteredCsvs.map((deck) => (
                <View key={deck.id} style={styles.itemCol}>
                  <View style={styles.itemRowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{deck.title}</Text>
                      <Text style={styles.itemMeta}>
                        {deck.csvType.toUpperCase()} · {deck.itemCount} items · Best{' '}
                        {Math.round(deck.bestPercentage)}%
                      </Text>
                    </View>
                    <Text style={styles.badgeFile}>{deck.attemptCount} runs</Text>
                  </View>
                  <View style={styles.itemActions}>
                    <Button
                      label={deck.csvType === 'quiz' ? 'Open Quiz' : 'Open Cards'}
                      variant="primary"
                      onPress={() => onLaunchDeck(deck)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Rename"
                      variant="secondary"
                      onPress={() => {
                        setRenameTarget(deck);
                        setRenameDraft(deck.title);
                      }}
                    />
                    <Button
                      label="Delete"
                      variant="danger"
                      onPress={() =>
                        Alert.alert('Delete CSV', `Remove "${deck.title}" from your cloud account?`, [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () =>
                              void deleteSavedCsvInCloud(deck.id).catch((err) =>
                                Alert.alert(
                                  'Delete Failed',
                                  err instanceof Error ? err.message : 'Please try again.'
                                )
                              ),
                          },
                        ])
                      }
                    />
                  </View>
                </View>
              ))
            )}
          </Card>
        ) : (
          <Card style={{ gap: 10 }}>
            {cloud.quizAttempts.length === 0 ? (
              <Text style={styles.emptyText}>{t(lang, 'noAttempts')}</Text>
            ) : (
              cloud.quizAttempts.map((attempt) => (
                <View key={attempt.id} style={styles.itemCol}>
                  <View style={styles.itemRowTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>{attempt.quizTitle}</Text>
                      <Text style={styles.itemMeta}>
                        {attempt.correctCount}/{attempt.totalQuestions} correct ·{' '}
                        {formatDuration(attempt.elapsedMs)} ·{' '}
                        {new Date(attempt.createdAtMs).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.scorePill,
                        { color: attempt.percentage >= 70 ? T.successText : T.amberSoftText },
                      ]}
                    >
                      {Math.round(attempt.percentage)}%
                    </Text>
                  </View>
                  <View style={styles.itemActions}>
                    <Button
                      label={t(lang, 'retryQuiz')}
                      variant="secondary"
                      onPress={() => handleRetryAttempt(attempt)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Delete"
                      variant="danger"
                      onPress={() =>
                        Alert.alert('Delete Attempt', 'Remove this attempt from score history?', [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () =>
                              void deleteQuizAttemptInCloud(attempt.id).catch((err) =>
                                Alert.alert(
                                  'Delete Failed',
                                  err instanceof Error ? err.message : 'Please try again.'
                                )
                              ),
                          },
                        ])
                      }
                    />
                  </View>
                </View>
              ))
            )}
          </Card>
        )}
      </ScrollView>

      <Modal visible={Boolean(renameTarget)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text style={styles.sectionTitle}>Rename Saved CSV</Text>
            <TextInput
              value={renameDraft}
              onChangeText={setRenameDraft}
              placeholder="Title"
              placeholderTextColor={T.textMuted}
              style={styles.searchInput}
              autoFocus
            />
            <View style={styles.itemActions}>
              <Button
                label="Cancel"
                variant="secondary"
                onPress={() => setRenameTarget(null)}
                style={{ flex: 1 }}
              />
              <Button
                label="Save"
                variant="primary"
                onPress={() => void handleConfirmRename()}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: T.bgCanvas },
  scroll: { padding: T.spacing.lg, gap: 14, paddingBottom: 32 },
  kicker: {
    color: T.amberSoftText,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  signinTitle: { color: T.textPrimary, fontSize: 22, fontWeight: '800' },
  signinDesc: { color: T.textSecondary, fontSize: 14, lineHeight: 20 },
  benefitBox: {
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderHairline,
    borderRadius: T.radius.md,
    padding: 12,
    gap: 3,
  },
  benefitTitle: { color: T.textPrimary, fontSize: 13, fontWeight: '700' },
  benefitDesc: { color: T.textMuted, fontSize: 12, lineHeight: 17 },
  errorText: { color: T.errorText, fontSize: 13, lineHeight: 19 },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarLg: { width: 48, height: 48, borderRadius: 24 },
  avatarLgFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: T.accentPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLgText: { color: T.accentPrimary, fontSize: 20, fontWeight: '800' },
  profileName: { color: T.textPrimary, fontSize: 17, fontWeight: '800' },
  profileEmail: { color: T.textSecondary, fontSize: 12 },
  syncTag: { color: T.successText, fontSize: 11, fontWeight: '700', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 10 },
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
  tabText: { color: T.textMuted, fontSize: 12, fontWeight: '700' },
  tabTextActive: { color: T.accentPrimary },
  searchInput: {
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderStrong,
    borderRadius: T.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: T.textPrimary,
    fontSize: 13,
  },
  sectionTitle: { color: T.textPrimary, fontSize: 15, fontWeight: '800' },
  emptyText: { color: T.textMuted, fontSize: 13, lineHeight: 19 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: T.radius.md,
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderHairline,
  },
  itemCol: {
    padding: 12,
    borderRadius: T.radius.md,
    backgroundColor: T.bgCanvas,
    borderWidth: 1,
    borderColor: T.borderHairline,
    gap: 10,
  },
  itemRowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemTitle: { color: T.textPrimary, fontSize: 14, fontWeight: '700' },
  itemMeta: { color: T.textMuted, fontSize: 12, marginTop: 2 },
  itemActions: { flexDirection: 'row', gap: 8 },
  badgeFile: { color: T.accentPrimary, fontSize: 11, fontWeight: '700' },
  deleteText: { color: T.errorText, fontSize: 12, fontWeight: '700' },
  scorePill: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  modalBackdrop: {
    flex: 1,
    backgroundColor: T.backdropBg,
    justifyContent: 'center',
    padding: T.spacing.lg,
  },
  modalCard: { gap: 12 },
});
