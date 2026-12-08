import { Stack } from 'expo-router';

/**
 * Admin stack — hosts the admin tab navigator and presents the petugas
 * create screen as a native bottom sheet (Figma "User - Create").
 */
export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="petugas-create"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: 'fitToContents',
        }}
      />
    </Stack>
  );
}
