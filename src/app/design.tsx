// TEMPORARY dev screen for the design-system visual pass (task 3.4).
// Renders every Button / TextInput / SelectInput state side by side.
// Delete after the design-system comparison is signed off.

import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { SelectInput } from '@/components/ui/select-input';
import { TextInput } from '@/components/ui/text-input';
import { ThemedText } from '@/components/themed-text';
import { Brand } from '@/constants/theme';

export default function DesignSystemScreen() {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle">Button</ThemedText>
        <View style={styles.row}>
          <Button label="Primary idle" />
          <Button label="Secondary idle" variant="secondary" />
        </View>
        <View style={styles.row}>
          <Button label="Primary hover/press" style={styles.simulateHover} />
          <Button label="Secondary hover" variant="secondary" style={styles.simulateHover} />
        </View>
        <View style={styles.row}>
          <Button label="Primary loading" loading />
          <Button label="Secondary loading" variant="secondary" loading />
        </View>
        <View style={styles.row}>
          <Button label="Primary disabled" disabled />
          <Button label="Secondary disabled" variant="secondary" disabled />
        </View>

        <ThemedText type="subtitle">Text Input</ThemedText>
        <TextInput label="Bordered / default" placeholder="Placeholder" />
        <TextInput label="Underline / default" type="underline" placeholder="Placeholder" />
        <TextInput label="Ghost / default" type="ghost" placeholder="Placeholder" />
        <TextInput
          label="Bordered / error"
          status="error"
          helper="Error message"
          placeholder="Placeholder"
        />
        <TextInput
          label="Bordered / success"
          status="success"
          helper="Success message"
          placeholder="Placeholder"
        />
        <TextInput
          label="With right icon"
          placeholder="Password"
          secureTextEntry
          rightIcon={<View style={styles.iconSlot} />}
        />

        <ThemedText type="subtitle">Select Input</ThemedText>
        <SelectInput label="Bordered / empty" />
        <SelectInput label="Bordered / filled" value="Petugas Parkir" />
        <SelectInput label="Underline / empty" type="underline" />
        <SelectInput
          label="Bordered / error"
          status="error"
          helper="Error message"
          onPress={() => {}}
        />
        <SelectInput
          label="Bordered / success"
          status="success"
          helper="Success message"
          value="Admin"
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Brand.background },
  content: { padding: 24, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 16 },
  simulateHover: {
    backgroundColor: Brand.primaryHover,
  },
  iconSlot: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: Brand.border,
  },
});
