/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * Parkirin brand tokens — mirrors the Figma design system (frame 33-895).
 * Components must reference these tokens, never hard-coded hexes.
 */
export const Brand = {
  primary: '#DB222A',
  primaryHover: '#C61E25',
  secondary: '#FF8600',
  secondaryTint: '#FFF4E8',
  success: '#16A34A',
  warning: '#F59E0B',
  info: '#2563EB',
  disabledFill: '#E9E9E9',
  disabledText: '#A3A3A3',
  border: '#D9D9D9',
  surface: '#FFFFFF',
  background: '#F5F6FA',
  avatarTint: '#F5BDC0',
  text: '#1E1E1E',
  textPlaceholder: '#A7A7A7',
  textSubtitle: '#7f7f7f',
  focusRingPrimary: 'rgba(219, 34, 42, 0.25)',
  focusRingSecondary: 'rgba(255, 134, 0, 0.25)',
} as const;

export const Radius = {
  input: 8,
  card: 12,
  pill: 24,
} as const;

/** Poppins type scale (sizes seen across the Figma screens). */
export const Typography = {
  display: { fontSize: 32, lineHeight: 40, weight: '700' },
  title: { fontSize: 24, lineHeight: 32, weight: '700' },
  heading: { fontSize: 20, lineHeight: 28, weight: '700' },
  body: { fontSize: 16, lineHeight: 24, weight: '400' },
  label: { fontSize: 14, lineHeight: 20, weight: '600' },
  caption: { fontSize: 12, lineHeight: 16, weight: '400' },
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

/** Loaded in `src/app/_layout.tsx` via @expo-google-fonts/{poppins,raleway}.
 *  Raleway mirrors the existing Figma screens; Poppins is available for
 *  opt-in use where a design calls for it. */
export const FontFamily = {
  regular: 'Raleway_400Regular',
  medium: 'Raleway_500Medium',
  semiBold: 'Raleway_600SemiBold',
  bold: 'Raleway_700Bold',
} as const;

export const FontPoppins = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semiBold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
