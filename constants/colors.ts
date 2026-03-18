// Sport Fusion Bingo — Design System Colors
// Inspired by Bingo Bash: vibrant gradients, dark backgrounds, gold accents

export const Colors = {
  // Dark base (stadium night atmosphere)
  background: '#0f0f1a',
  surface: '#1a1a2e',
  surfaceElevated: '#16213e',
  surfaceHighlight: '#1f1f35',

  // Gold / premium accent
  gold: '#FFD700',
  goldDark: '#B8860B',
  goldLight: '#FFED4E',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#A0A8C0',
  textMuted: '#5A6080',
  textInverse: '#0f0f1a',

  // Action colors
  success: '#00E676',
  successDark: '#00C853',
  error: '#FF5252',
  errorDark: '#C62828',
  warning: '#FFB74D',
  info: '#40C4FF',

  // Chip / currency colors
  chip: '#FFD700',
  chipBg: '#2A2100',
  premium: '#E040FB',
  premiumBg: '#1A0D20',

  // Card colors
  cardBg: '#1E1E3A',
  cardBorder: '#2D2D5A',
  cellDefault: '#252545',
  cellMarked: '#FFD700',
  cellMarkedText: '#0f0f1a',
  freeSpace: '#00E676',

  // Overlays
  overlay: 'rgba(0,0,0,0.7)',
  overlayLight: 'rgba(0,0,0,0.4)',
} as const;

// Sport-specific themes
export const SportThemes = {
  soccer: {
    primary: '#2E7D32',
    secondary: '#81C784',
    accent: '#FFD700',
    background: ['#1B5E20', '#2E7D32', '#388E3C'] as string[],
    cardBg: '#1A3D1C',
    icon: '⚽',
    gradient: ['#0D3B0F', '#1B5E20'] as string[],
  },
  football: {
    primary: '#5D4037',
    secondary: '#FF8F00',
    accent: '#FFD700',
    background: ['#3E2723', '#5D4037', '#8D6E63'] as string[],
    cardBg: '#2E1A12',
    icon: '🏈',
    gradient: ['#1A0E08', '#3E2723'] as string[],
  },
  basketball: {
    primary: '#E65100',
    secondary: '#FF8F00',
    accent: '#FFD700',
    background: ['#BF360C', '#E64A19', '#FF5722'] as string[],
    cardBg: '#3D1A0A',
    icon: '🏀',
    gradient: ['#1A0A03', '#BF360C'] as string[],
  },
  hockey: {
    primary: '#0D47A1',
    secondary: '#90CAF9',
    accent: '#C0C0C0',
    background: ['#082171', '#0D47A1', '#1565C0'] as string[],
    cardBg: '#081630',
    icon: '🏒',
    gradient: ['#040B2E', '#0D47A1'] as string[],
  },
  baseball: {
    primary: '#B71C1C',
    secondary: '#EF9A9A',
    accent: '#FFD700',
    background: ['#7F0000', '#B71C1C', '#E53935'] as string[],
    cardBg: '#2A0808',
    icon: '⚾',
    gradient: ['#1A0303', '#7F0000'] as string[],
  },
  cricket: {
    primary: '#1B5E20',
    secondary: '#F9A825',
    accent: '#FFD700',
    background: ['#0D3B0F', '#1B5E20', '#2E7D32'] as string[],
    cardBg: '#0D2410',
    icon: '🏏',
    gradient: ['#061A08', '#1B5E20'] as string[],
  },
  rugby: {
    primary: '#4A148C',
    secondary: '#CE93D8',
    accent: '#FFD700',
    background: ['#2D0050', '#4A148C', '#6A1B9A'] as string[],
    cardBg: '#1A0530',
    icon: '🏉',
    gradient: ['#120020', '#4A148C'] as string[],
  },
  tennis: {
    primary: '#F9A825',
    secondary: '#81C784',
    accent: '#FFFF00',
    background: ['#E65100', '#F57F17', '#F9A825'] as string[],
    cardBg: '#3D2800',
    icon: '🎾',
    gradient: ['#1A1100', '#E65100'] as string[],
  },
  golf: {
    primary: '#558B2F',
    secondary: '#DCE775',
    accent: '#FFD700',
    background: ['#33691E', '#558B2F', '#7CB342'] as string[],
    cardBg: '#1A2E0D',
    icon: '⛳',
    gradient: ['#0D1A06', '#33691E'] as string[],
  },
  mma: {
    primary: '#F44336',
    secondary: '#FF8A65',
    accent: '#FF1744',
    background: ['#B71C1C', '#D32F2F', '#F44336'] as string[],
    cardBg: '#2A0808',
    icon: '🥊',
    gradient: ['#1A0303', '#B71C1C'] as string[],
  },
} as const;

export type SportId = keyof typeof SportThemes;
