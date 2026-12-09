import { Pressable, Image, Linking, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';

/** WhatsApp of the admin who resets passwords (Figma `Forgot Password`). */
const ADMIN_WA_URL = 'https://wa.me/6285283363405';

/** Forgot password (AUTH flow) — Figma `38-2497`: contact admin via WhatsApp. */
export default function ForgotPasswordScreen() {
  function openWhatsApp() {
    void Linking.openURL(ADMIN_WA_URL);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={() => router.back()}
            style={styles.back}>
            <Feather name="arrow-left" size={22} color={Brand.text} />
          </Pressable>
        </View>

        <View style={styles.hero}>
          <Image
            source={require('@/assets/images/logo-parkirin-horizontal.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Kamu Lupa Password?</Text>
          <Text style={styles.body}>
            Kalau kamu lupa password kamu bisa tap tombol dibawah ini untuk
            menghubungi Admin
          </Text>
          <Button label="Kirim ke Admin" onPress={openWhatsApp} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24 },
  headerRow: { marginTop: 8 },
  back: { padding: 4 },
  hero: { alignItems: 'center', marginTop: 48 },
  logo: { width: 160, height: 176 },
  content: { gap: 16, marginTop: 48 },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 36,
    color: Brand.text,
  },
  body: {
    fontFamily: FontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: Brand.text,
  },
});
