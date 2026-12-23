import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DarkThemeTokens as T } from '../theme';

interface StatTileProps {
  label: string;
  value: string | number;
  accent?: 'default' | 'plum' | 'amber' | 'success';
}

export function StatTile({ label, value, accent = 'default' }: StatTileProps) {
  const valueColor =
    accent === 'plum'
      ? T.accentPrimary
      : accent === 'amber'
        ? T.amberSoftText
        : accent === 'success'
          ? T.successText
          : T.textPrimary;

  return (
    <View style={styles.tile}>
      <Text style={[styles.value, { color: valueColor }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    backgroundColor: T.bgSurface,
    borderWidth: 1,
    borderColor: T.borderHairline,
    borderRadius: T.radius.md,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  value: {
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  label: {
    marginTop: 4,
    fontSize: 11,
    color: T.textMuted,
    fontWeight: '600',
    textAlign: 'center',
  },
});
