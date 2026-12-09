import { Tabs } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { Brand, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Admin Parkir tabs: Home / Petugas / Pengaturan (PRD AUTH-4). */
export default function AdminTabsLayout() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme === 'dark' ? 'dark' : 'light'];

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Brand.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        headerShown: false,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Feather name="home" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="petugas"
        options={{
          title: 'Petugas',
          tabBarIcon: ({ color, size }) => <Feather name="users" size={size} color={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="pengaturan"
        options={{
          title: 'Pengaturan',
          tabBarIcon: ({ color, size }) => <Feather name="settings" size={size} color={String(color)} />,
        }}
      />
    </Tabs>
  );
}
