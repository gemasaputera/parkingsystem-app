/**
 * Theme hook. The Parkirin design (Figma) is light-only for this slice —
 * dark mode is a non-goal — so the palette is pinned to light.
 * Reintroduce useColorScheme here when a dark theme is designed.
 */

import { Colors } from '@/constants/theme';

export function useTheme() {
  return Colors.light;
}
