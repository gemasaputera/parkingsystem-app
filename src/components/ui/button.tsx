import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { Brand, FontFamily, Radius } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  /** Stretch to the parent width (default) or hug content. */
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

/**
 * Parkirin button — mirrors the Figma "Button" component set:
 * pill shape, Raleway SemiBold 16, height 48, padding 24,
 * primary #DB222A / secondary #FF8600, states idle / pressed /
 * focus-visible (web) / disabled / loading.
 */
/** react-native-web extends the Pressable style callback with hover/focus. */
type WebPressableState = {
  pressed: boolean;
  hovered?: boolean;
  focused?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  leftIcon,
  rightIcon,
  style,
}: ButtonProps) {
  const inert = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inert, busy: loading }}
      onPress={inert ? undefined : onPress}
      style={(rawState) => {
        const { pressed, hovered, focused } = rawState as WebPressableState;
        return [
          styles.base,
          styles[variant],
          fullWidth && styles.fullWidth,
          pressed && pressStyles[variant],
          hovered && !pressed && !inert && hoverStyles[variant],
          // Keyboard focus ring — web only; native uses pressed feedback.
          focused && Platform.OS === 'web' && !inert && focusStyles[variant],
          inert && styles.disabled,
          style,
        ];
      }}>
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor[variant]} />
      ) : (
        leftIcon
      )}
      <Text style={[styles.label, labelStyles[variant], loading && styles.labelLoading]}>
        {label}
      </Text>
      {!loading && rightIcon}
    </Pressable>
  );
}

const spinnerColor: Record<ButtonVariant, string> = {
  primary: Brand.surface,
  secondary: Brand.secondary,
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 60,
    minHeight: 60,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: Radius.pill,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  primary: {
    backgroundColor: Brand.primary,
  },
  secondary: {
    backgroundColor: Brand.surface,
    borderWidth: 1.5,
    borderColor: Brand.secondary,
  },
  disabled: {
    backgroundColor: Brand.disabledFill,
    borderColor: Brand.disabledFill,
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  labelLoading: {
    opacity: 0.4,
  },
});

const pressStyles = StyleSheet.create({
  primary: { backgroundColor: Brand.primaryHover },
  secondary: { backgroundColor: Brand.secondaryTint },
});

const hoverStyles = StyleSheet.create({
  primary: { backgroundColor: Brand.primaryHover },
  secondary: { backgroundColor: Brand.secondaryTint },
});

const focusStyles = StyleSheet.create({
  primary: {
    // 4px ring at 25% opacity, no blur (Figma drop-shadow spread ring)
    boxShadow: `0 0 0 4px ${Brand.focusRingPrimary}`,
  },
  secondary: {
    boxShadow: `0 0 0 4px ${Brand.focusRingSecondary}`,
  },
});

const labelStyles: Record<ButtonVariant, StyleProp<TextStyle>> = StyleSheet.create({
  primary: { color: Brand.surface },
  secondary: { color: Brand.secondary },
});
