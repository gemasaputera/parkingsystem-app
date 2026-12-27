import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Brand, FontFamily, FontPoppins, Radius } from '@/constants/theme';

export type SelectType = 'bordered' | 'underline' | 'ghost';
export type SelectStatus = 'default' | 'error' | 'success';

export type SelectInputProps = {
  label: string;
  /** Selected value; when absent the gray placeholder shows (Empty state). */
  value?: string | null;
  placeholder?: string;
  type?: SelectType;
  status?: SelectStatus;
  helper?: string;
  onPress?: () => void;
  disabled?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
};

const statusColor: Record<SelectStatus, string> = {
  default: Brand.border,
  error: Brand.primary,
  success: Brand.success,
};

/**
 * Parkirin select input — mirrors the Figma "Select Input" set:
 * label above the trigger (Raleway SemiBold 14), trigger row height 48
 * with value or gray placeholder plus a chevron on the right, types
 * bordered / underline / ghost, statuses default / error / success
 * (stroke + chevron tint), Empty/Filled states. The option menu/sheet
 * is owned by the screen that renders it (onPress).
 */
export function SelectInput({
  label,
  value,
  placeholder = 'Placeholder',
  type = 'bordered',
  status = 'default',
  helper,
  onPress,
  disabled = false,
  containerStyle,
}: SelectInputProps) {
  const [focused, setFocused] = useState(false);
  const accent = statusColor[status];
  const filled = value != null && value !== '';

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        {...(Platform.OS === 'web'
          ? { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }
          : {})}
        style={({ pressed }) => [
          styles.trigger,
          triggerTypes[type],
          { borderColor: focused || pressed ? Brand.text : accent },
          disabled && styles.disabled,
        ]}>
        <Text
          style={[styles.value, filled ? styles.valueText : styles.placeholderText]}
          numberOfLines={1}>
          {filled ? value : placeholder}
        </Text>
        <Chevron color={status === 'default' ? Brand.textPlaceholder : accent} />
      </Pressable>
      {helper && status !== 'default' ? (
        <Text style={[styles.helper, { color: accent }]}>{helper}</Text>
      ) : null}
    </View>
  );
}

function Chevron({ color, size = 12 }: { color: string; size?: number }) {
  // Small downward chevron built from two rotated bars (no icon dependency).
  const bar = {
    width: 2,
    height: size / 2,
    borderRadius: 1,
    backgroundColor: color,
  } as const;
  return (
    <View style={styles.chevron}>
      <View style={[bar, { transform: [{ rotate: '135deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-135deg' }] }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
    alignSelf: 'stretch',
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: 14,
    lineHeight: 16,
    color: Brand.text,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 16,
    backgroundColor: Brand.surface,
  },
  value: {
    flex: 1,
    fontSize: 16,
  },
  valueText: {
    fontFamily: FontPoppins.semiBold,
    color: Brand.text,
  },
  placeholderText: {
    fontFamily: FontPoppins.semiBold,
    color: Brand.textPlaceholder,
  },
  helper: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  disabled: {
    opacity: 0.5,
  },
  chevron: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: 14,
    height: 8,
  },
});

const triggerTypes: Record<SelectType, StyleProp<ViewStyle>> = {
  bordered: {
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: Radius.input,
  },
  underline: {
    borderBottomWidth: 1.5,
    borderBottomColor: Brand.border,
    borderRadius: 0,
  },
  ghost: {
    backgroundColor: Brand.background,
    borderRadius: Radius.input,
  },
};
