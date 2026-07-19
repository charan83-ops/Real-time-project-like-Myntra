// Centralized Theme Design Tokens for E-Commerce App (Myntra-like)
// All colors, fonts, spacing, margins and sizes are declared here. No hardcoding.

export interface ThemeColors {
  background: string;
  cardBackground: string;
  primaryText: string;
  secondaryText: string;
  accent: string;       // Myntra Pink (#FF3E6C)
  border: string;
  success: string;
  warning: string;
  danger: string;
  statusBar: 'light-content' | 'dark-content';
  divider: string;
  inputBg: string;
  inputText: string;
  placeholder: string;
  shadowColor: string;
}

export interface TypographyTokens {
  fontFamily: {
    regular: string;
    medium: string;
    bold: string;
  };
  fontSize: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
  };
  lineHeight: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
}

export interface SpacingTokens {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
}

export interface ThemeSchema {
  colors: ThemeColors;
  typography: TypographyTokens;
  spacing: SpacingTokens;
  borderRadius: {
    small: number;
    medium: number;
    large: number;
    round: number;
  };
}

// Typography Configuration (Standardizing for premium layout look)
const typography: TypographyTokens = {
  fontFamily: {
    regular: 'System', // Fallback to System on RN. EAS / Google Fonts Outfit or Roboto can be configured
    medium: 'System',
    bold: 'System',
  },
  fontSize: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 24,
  },
  lineHeight: {
    sm: 14,
    md: 18,
    lg: 22,
    xl: 28,
  }
};

// Spacing Configuration
const spacing: SpacingTokens = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

// Border Radius Configuration
const borderRadius = {
  small: 4,
  medium: 8,
  large: 12,
  round: 9999,
};

// 1. Light Theme
export const lightTheme: ThemeSchema = {
  colors: {
    background: '#F9F9FB',
    cardBackground: '#FFFFFF',
    primaryText: '#282C3F',
    secondaryText: '#7E808C',
    accent: '#FF3E6C',
    border: '#EAEAEC',
    success: '#03A685',
    warning: '#FF9900',
    danger: '#FF3E6C',
    statusBar: 'dark-content',
    divider: '#F5F5F6',
    inputBg: '#F5F5F6',
    inputText: '#282C3F',
    placeholder: '#94969F',
    shadowColor: '#000000',
  },
  typography,
  spacing,
  borderRadius,
};

// 2. Dark Theme
export const darkTheme: ThemeSchema = {
  colors: {
    background: '#121214',
    cardBackground: '#1E1E22',
    primaryText: '#F5F5F6',
    secondaryText: '#94969F',
    accent: '#FF5A84', // Slightly lighter/vibrant pink for dark mode contrast
    border: '#2C2C35',
    success: '#05C09B',
    warning: '#FFAA22',
    danger: '#FF5A84',
    statusBar: 'light-content',
    divider: '#2C2C35',
    inputBg: '#2C2C35',
    inputText: '#F5F5F6',
    placeholder: '#7E808C',
    shadowColor: '#000000',
  },
  typography,
  spacing,
  borderRadius,
};

// 3. Extendable Theme: Sunset Lavender (for demonstration of extendability)
export const sunsetTheme: ThemeSchema = {
  colors: {
    background: '#F4EFF7',
    cardBackground: '#FFFFFF',
    primaryText: '#3B2F4C',
    secondaryText: '#78668E',
    accent: '#8E44AD', // Elegant Purple branding
    border: '#E8DFF5',
    success: '#27AE60',
    warning: '#F39C12',
    danger: '#C0392B',
    statusBar: 'dark-content',
    divider: '#F1EBF9',
    inputBg: '#F1EBF9',
    inputText: '#3B2F4C',
    placeholder: '#A899BE',
    shadowColor: '#8E44AD',
  },
  typography,
  spacing,
  borderRadius,
};

// Theme registry to index all available themes
export const THEMES = {
  light: lightTheme,
  dark: darkTheme,
  sunset: sunsetTheme,
};

export type ThemeType = keyof typeof THEMES;
