import { Tabs } from 'expo-router';
import {HomeIcon, User} from 'lucide-react-native';

import { Brand, Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

/** Penjaga Parkir tabs: Home / Scan / Akun (PRD AUTH-4). */
export default function PenjagaTabsLayout() {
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
          tabBarIcon: ({ color, size }) => <HomeIcon size={size} color={String(color)} />,
        }}
      />
      {/* <Tabs.Screen
        name="scan"
        options={{
          title: 'Scan',
          tabBarStyle: { display: 'none' },
          tabBarIcon: ({ color, size }) => <Feather name="camera" size={size} color={String(color)} />,
        }}
      /> */}
      <Tabs.Screen
        name="akun"
        options={{
          title: 'Akun',
          tabBarIcon: ({ color, size }) => <User size={size} color={String(color)} />,
        }}
      />
    </Tabs>
  );
}
