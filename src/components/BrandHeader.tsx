import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../i18n';
import { DarkThemeTokens as T } from '../theme';
import type { AppLanguage, CloudUserInfo } from '../types';

interface BrandHeaderProps {
  lang: AppLanguage;
  onToggleLang: () => void;
  user?: CloudUserInfo | null;
  onOpenPrompt?: () => void;
  onPressAccount?: () => void;
  title?: string;
  subtitle?: string;
}

export function BrandHeader({
  lang,
  onToggleLang,
  user,
  onOpenPrompt,
  onPressAccount,
  title,
  subtitle,
}: BrandHeaderProps) {
  const initial = user?.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U';

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Image
          source={require('../../assets/logo-white.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.rightControls}>
          <Pressable
            onPress={onToggleLang}
            style={({ pressed }) => [styles.langBtn, pressed && { opacity: 0.75 }]}
            accessibilityLabel="Toggle language"
          >
            <Text style={styles.langText}>{lang === 'en' ? 'ENG' : 'ALB'}</Text>
          </Pressable>

          {onOpenPrompt ? (
            <Pressable
              onPress={onOpenPrompt}
              style={({ pressed }) => [styles.promptBtn, pressed && { opacity: 0.85 }]}
            >
              <Ionicons name="sparkles" size={12} color={T.amberText} />
              <Text style={styles.promptText}>{t(lang, 'aiPrompt')}</Text>
            </Pressable>
          ) : null}

          {onPressAccount ? (
            <Pressable
              onPress={onPressAccount}
              style={({ pressed }) => [
                styles.authBtn,
                user && styles.authBtnSignedIn,
                pressed && { opacity: 0.8 },
              ]}
            >
              {user ? (
                user.photoUrl ? (
                  <Image source={{ uri: user.photoUrl }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarText}>{initial}</Text>
                  </View>
                )
              ) : (
                <Text style={styles.authBtnText}>{t(lang, 'signIn')}</Text>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>

      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: T.spacing.md,
    paddingTop: T.spacing.sm,
    paddingBottom: T.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: T.borderHairline,
    backgroundColor: T.bgCanvas,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  logo: {
    width: 120,
    height: 30,
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  langBtn: {
    backgroundColor: T.bgSubtle,
    borderWidth: 1,
    borderColor: T.borderStrong,
    borderRadius: T.radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  langText: {
    color: T.textPrimary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  promptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: T.amberBg,
    borderRadius: T.radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  promptText: {
    color: T.amberText,
    fontSize: 11,
    fontWeight: '800',
  },
  authBtn: {
    backgroundColor: T.bgSubtle,
    borderWidth: 1,
    borderColor: T.borderStrong,
    borderRadius: T.radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  authBtnSignedIn: {
    paddingHorizontal: 2,
    paddingVertical: 2,
    borderRadius: 999,
    borderColor: T.accentPrimaryBorder,
  },
  authBtnText: {
    color: T.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  avatarFallback: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: T.accentPrimarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: T.accentPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    marginTop: 12,
    color: T.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    marginTop: 4,
    color: T.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
