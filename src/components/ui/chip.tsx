import { StyleSheet, Text, View } from 'react-native';
import { Brand, FontPoppins } from '@/constants/theme';

export type ChipVariant = 'ghost' | 'solid' | 'muted' | 'outline';
export type ChipColor = 'red' | 'green' | 'yellow' | 'blue';

/** Named colors resolve to Brand tokens; any other string is used as a raw hex. */
const palette: Record<ChipColor, string> = {
  red: Brand.primary,
  green: Brand.success,
  yellow: Brand.warning,
  blue: Brand.info,
};

function resolveColor(color: ChipColor | string): string {
  return color in palette ? palette[color as ChipColor] : color;
}

/** #RRGGBB → rgba() at the given opacity, so tints track the token. */
function tint(hex: string, opacity: number): string {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export interface ChipProps {
  value: string;
  /** Visual weight — defaults to `muted` (tinted badge, like the list badges). */
  variant?: ChipVariant;
  /** Named theme color or any hex — defaults to red. */
  color?: ChipColor | string;
}

const Chip = ({ value, variant = 'muted', color = 'red' }: ChipProps) => {
  const resolved = resolveColor(color);

  return (
    <View
      style={[
        styles.container,
        variant === 'solid' && { backgroundColor: resolved },
        variant === 'muted' && { backgroundColor: tint(resolved, 0.12) },
        variant === 'outline' && { borderWidth: 1.5, borderColor: resolved },
      ]}>
      <Text style={[styles.badgeValue, { color: variant === 'solid' ? Brand.surface : resolved }]}>
        {value}
      </Text>
    </View>
  );
};

export default Chip;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: 120,
    gap: 4,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeValue: { fontFamily: FontPoppins.bold, fontSize: 12 },
});
