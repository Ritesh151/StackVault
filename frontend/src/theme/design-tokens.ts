/**
 * Centralized design tokens for the StackVault architectural off-white theme.
 * Keep visual constants aligned with src/app/globals.css @theme variables.
 */
export const designTokens = {
  colors: {
    background: {
      main: '#F4F6F9',
      secondary: '#EAEEF4',
      surface: '#FFFFFF',
      elevated: '#FAFBFD',
    },
    text: {
      primary: '#18222F',
      secondary: '#5D6778',
      muted: '#8A94A6',
    },
    border: {
      default: '#E4E8F0',
      strong: '#D0D7E3',
    },
    accent: {
      primary: '#1E344B',
      hover: '#152638',
      soft: '#EBF0F6',
    },
    status: {
      success: '#167B56',
      successSoft: '#E9F8F2',
      warning: '#B86914',
      warningSoft: '#FEF4E6',
      danger: '#D14343',
      dangerSoft: '#FDEEEE',
      info: '#2264D1',
      infoSoft: '#ECF3FF',
    },
  },
  motion: {
    microMs: 160,
    hoverMs: 220,
    modalMs: 240,
    pageMs: 280,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  },
} as const;
