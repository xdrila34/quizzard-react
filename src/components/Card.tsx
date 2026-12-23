import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { DarkThemeTokens as T } from '../theme';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  highlight?: 'none' | 'plum' | 'amber' | 'success' | 'error';
}

export function Card({ children, style, highlight = 'none' }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        highlight === 'plum' && styles.plum,
        highlight === 'amber' && styles.amber,
        highlight === 'success' && styles.success,
        highlight === 'error' && styles.error,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: T.bgSurface,
    borderRadius: T.radius.lg,
    borderWidth: 1,
    borderColor: T.borderHairline,
    padding: T.spacing.lg,
  },
  plum: {
    borderColor: T.accentPrimaryBorder,
    backgroundColor: T.bgElevated,
  },
  amber: {
    borderColor: T.amberBorder,
    backgroundColor: T.amberSoftBg,
  },
  success: {
    borderColor: T.successBorder,
    backgroundColor: T.successSoftBg,
  },
  error: {
    borderColor: T.errorBorder,
    backgroundColor: T.errorSoftBg,
  },
});
