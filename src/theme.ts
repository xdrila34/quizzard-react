export const DarkThemeTokens = {
  // 60% Neutral Canvas (Deep Obsidian)
  bgCanvas: '#0f1014',
  bgSubtle: '#20222c',
  navbarBg: 'rgba(15, 16, 20, 0.94)',
  backdropBg: 'rgba(5, 5, 8, 0.78)',

  // 30% Structural Surfaces & Typography
  bgSurface: '#17181f',
  bgElevated: '#1d1f28',
  borderHairline: '#2a2c38',
  borderStrong: '#3e4152',
  textPrimary: '#f2f0f5',
  textSecondary: '#c1bcc9',
  textMuted: '#8e8999',

  // Wizard Plum (Primary Brand & Quiz)
  accentPrimary: '#b88cc7',
  accentPrimaryHover: '#caa4d7',
  accentPrimarySoft: 'rgba(114, 77, 126, 0.24)',
  accentPrimaryBorder: 'rgba(184, 140, 199, 0.42)',
  onPrimary: '#1a0f1f',

  // Warm Amber (AI Prompt CTA, Warnings, Study Again)
  amberBg: '#f59e0b',
  amberHover: '#fbbf24',
  amberText: '#1a1102',
  amberSoftText: '#fcd34d',
  amberSoftBg: 'rgba(245, 158, 11, 0.14)',
  amberBorder: 'rgba(245, 158, 11, 0.45)',

  // Botanical Emerald (Success / Known)
  successText: '#6ee7b7',
  successAccent: '#34d399',
  successSoftBg: 'rgba(52, 211, 153, 0.14)',
  successBorder: 'rgba(52, 211, 153, 0.4)',
  onSuccess: '#042419',

  // Crimson Coral (Error / Incorrect)
  errorText: '#fca5a5',
  errorAccent: '#f87171',
  errorSoftBg: 'rgba(248, 113, 113, 0.14)',
  errorBorder: 'rgba(248, 113, 113, 0.4)',

  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    pill: 999,
  },

  spacing: {
    xs: 6,
    sm: 10,
    md: 14,
    lg: 18,
    xl: 24,
  },
} as const;
