import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { Brand, FontFamily } from '@/constants/theme';
import { type ButtonVariant } from './button';

/**
 * Parkirin grouped option buttons — mirrors the Figma "GroupButtonInput"
 * component set: segmented pill row where the selected option is filled
 * with the brand primary and the rest stay transparent.
 */
export type GroupButtonInputProps = {
    label: string;
    options: { label: string; value: string }[];
    selected?: string;
    onSelect?: (value: string) => void;
    variant?: ButtonVariant;
    disabled?: boolean;
};

export function GroupButtonInput({
    label,
    options,
    selected,
    onSelect,
    variant = 'primary',
    disabled = false,
}: GroupButtonInputProps) {
    return (
        <View>
            <Text style={styles.label}>{label}</Text>
            <View
                style={{
                    padding: 8,
                    flexDirection: 'row',
                    gap: 8,
                    backgroundColor: Brand.background,
                    borderRadius: 8,
                }}>
                {options.map((option) => (
                    <Pressable
                        key={option.value}
                        accessibilityRole="button"
                        accessibilityState={{ disabled }}
                        onPress={disabled ? undefined : () => onSelect?.(option.value)}
                        style={[
                            styles.option,
                            selected === option.value && optionFill[variant],
                        ]}>
                        <Text
                            style={[
                                styles.optionLabel,
                                optionLabelStyles[variant],
                                selected === option.value && styles.optionLabelSelected,
                            ]}>
                            {option.label}
                        </Text>
                    </Pressable>
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    label: {
        fontFamily: FontFamily.semiBold,
        fontSize: 16,
        lineHeight: 24,
        marginBottom: 8,
    },
    option: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 8,
        borderRadius: 8,
        height: 40,
    },
    optionLabel: {
        fontFamily: FontFamily.semiBold,
        fontSize: 16,
        lineHeight: 24,
    },
    optionLabelSelected: {
        color: Brand.surface,
    },
});

const optionFill: Record<ButtonVariant, StyleProp<TextStyle>> = StyleSheet.create({
    primary: { backgroundColor: Brand.primary },
    secondary: { backgroundColor: Brand.secondary },
});

const optionLabelStyles: Record<ButtonVariant, StyleProp<TextStyle>> = StyleSheet.create({
    primary: { color: Brand.text },
    secondary: { color: Brand.text },
});
