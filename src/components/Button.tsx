import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { DarkThemeTokens as T } from '../theme';

type ButtonVariant = 'primary' | 'amber' | 'secondary' | 'success' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  fullWidth = false,
  style,
}: ButtonProps) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text style={[styles.label, labelStyles[variant]]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: T.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.99 }],
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});

const variantStyles: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: T.accentPrimary,
    borderColor: T.accentPrimary,
  },
  amber: {
    backgroundColor: T.amberBg,
    borderColor: T.amberBg,
  },
  secondary: {
    backgroundColor: T.bgSubtle,
    borderColor: T.borderStrong,
  },
  success: {
    backgroundColor: T.successSoftBg,
    borderColor: T.successBorder,
  },
  danger: {
    backgroundColor: T.errorSoftBg,
    borderColor: T.errorBorder,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
};

const labelStyles: Record<ButtonVariant, { color: string }> = {
  primary: { color: T.onPrimary },
  amber: { color: T.amberText },
  secondary: { color: T.textPrimary },
  success: { color: T.successText },
  danger: { color: T.errorText },
  ghost: { color: T.accentPrimary },
};
