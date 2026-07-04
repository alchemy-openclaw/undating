// Centralized theme for Undating -- subtle, warm, not meat-markety

export const colors = {
  // Primary: warm coral -- inviting, not aggressive
  primary: '#e91e63',
  primaryLight: '#f8bbd0',
  primaryDark: '#ad1457',

  // Accent: teal for "available" state
  accent: '#00897b',
  accentLight: '#b2dfdb',

  // Warning: amber for timer / overstayed
  warning: '#f59e0b',
  danger: '#dc2626',

  // Neutrals
  bg: '#0f0f0f',
  bgCard: '#1e1e1e',
  bgSurface: '#2a2a2a',
  textPrimary: '#f5f5f5',
  textSecondary: '#a0a0a0',
  textMuted: '#666666',
  border: '#333333',

  // Status
  available: '#4caf50',
  unavailable: '#757575',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  full: 9999,
};

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const },
  heading: { fontSize: 20, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  label: { fontSize: 14, fontWeight: '500' as const },
};
