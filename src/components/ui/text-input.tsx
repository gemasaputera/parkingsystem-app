import { forwardRef, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
  type StyleProp,
  type TextInputProps as RNTextInputProps,
  type ViewStyle,
  Pressable,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native'

import { Brand, FontFamily, FontPoppins, Radius } from '@/constants/theme';

export type InputType = 'bordered' | 'underline' | 'ghost';
export type InputStatus = 'default' | 'error' | 'success';

export type TextInputProps = RNTextInputProps & {
  label: string;
  /** Field style — mirrors the Figma "Text Input" set. */
  type?: InputType;
  /** Validation status; `error`/`success` render helper in the status color. */
  status?: InputStatus;
  helper?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  isPassword?: boolean;
};

const statusColor: Record<InputStatus, string> = {
  default: Brand.border,
  error: Brand.primary,
  success: Brand.success,
};

/**
 * Parkirin text input — mirrors the Figma "Text Input" component set:
 * label above the field (Raleway SemiBold 14), field height 48
 * (Raleway Regular 16, placeholder #A7A7A7), types bordered /
 * underline / ghost, statuses default / error / success with helper
 * text, optional left/right icon slots.
 */
export const TextInput = forwardRef<React.ElementRef<typeof RNTextInput>, TextInputProps>(function TextInput(
  { label, type = 'bordered', status = 'default', helper, leftIcon, rightIcon, containerStyle, style, isPassword = false, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const accent = statusColor[status];

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const passwordInput = useMemo(() => (label.toLowerCase() === "password" || isPassword), [isPassword, label]);
  const isSecured = useMemo(() => passwordInput && !isPasswordVisible, [passwordInput, isPasswordVisible]);

  const handleTogglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.field,
          fieldTypes[type],
          { borderColor: focused ? Brand.text : accent },
        ]}>
        {leftIcon}
        <RNTextInput
          ref={ref}
          placeholderTextColor={Brand.textPlaceholder}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, style]}
          secureTextEntry={isSecured}
          {...rest}
        />
        {passwordInput ?
          <Pressable style={styles.iconButton} onPress={handleTogglePasswordVisibility}>
            {isPasswordVisible ? <EyeOff size={20} color={Brand.text} /> : <Eye size={20} color={Brand.text} />}
          </Pressable> : null}
        {rightIcon}
      </View>
      {helper && status !== 'default' ? (
        <Text style={[styles.helper, { color: accent }]}>{helper}</Text>
      ) : null}
    </View>
  );
});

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
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 16,
    backgroundColor: Brand.surface,
  },
  input: {
    flex: 1,
    fontFamily: FontPoppins.medium,
    fontSize: 16,
    paddingVertical: 0,
    color: Brand.text,
  },
  helper: {
    fontFamily: FontFamily.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  iconButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  }
});

const fieldTypes: Record<InputType, StyleProp<ViewStyle>> = {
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
