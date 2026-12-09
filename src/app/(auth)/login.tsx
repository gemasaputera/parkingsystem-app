import { useState } from 'react';
import { Pressable, Image, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { TextInput } from '@/components/ui/text-input';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand, FontFamily } from '@/constants/theme';
import { supabase, syntheticEmail } from '@/utils/supabase';

/** Attendants log in with a bare username (AUTH-1); admins use their email. */
function toEmail(input: string): string {
  return input.includes('@') ? input : syntheticEmail(input);
}

/** Email/username alphabet: letters, digits, @ . _ + - — everything else
 *  (spaces, < > ( ) quotes, emoji, ...) is stripped as it is typed. */
const IDENTIFIER_DISALLOWED = /[^A-Za-z0-9@._+-]/g;

function sanitizeIdentifier(raw: string): string {
  return raw.replace(IDENTIFIER_DISALLOWED, '');
}

/** Passwords may not contain whitespace — stripped as it is typed. */
const PASSWORD_DISALLOWED = /\s/g;

function sanitizePassword(raw: string): string {
  return raw.replace(PASSWORD_DISALLOWED, '');
}

export default function LoginScreen() {
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const deactivated = reason === 'deactivated';

  async function handleLogin() {
    if (!identifier.trim() || !password) {
      setError('Isi email/username dan password.');
      return;
    }
    setLoading(true);
    setError(null);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: toEmail(identifier),
      password,
    });

    if (signInError) {
      setError(signInError.message === 'Invalid login credentials'
        ? 'Email/username atau password salah.'
        : signInError.message);
      setLoading(false);
      return;
    }
    // Success: the root session bootstrap picks up SIGNED_IN and
    // routes by role (deactivated accounts are signed out there and
    // land back here with the deactivation notice).
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.hero}>
          <Image
            source={require('@/assets/images/logo-parkirin-horizontal.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.form}>
          {deactivated ? (
            <ThemedText type="small" style={styles.deactivated}>
              Akun Anda dinon-aktifkan. Hubungi Admin Parkir.
            </ThemedText>
          ) : null}
          <TextInput
            label="Email/Username"
            placeholder="Masukkan email atau username"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={identifier}
            onChangeText={(raw) => {
              const cleaned = sanitizeIdentifier(raw);
              if (cleaned !== raw) {
                setIdentifierError('Spasi dan simbol tidak diperbolehkan.');
              } else if (identifierError) {
                setIdentifierError(null);
              }
              setIdentifier(cleaned);
            }}
            status={identifierError || error ? 'error' : 'default'}
            helper={(identifierError ?? error) ?? undefined}
          />
          <TextInput
            label="Password"
            placeholder="Masukkan password"
            value={password}
            onChangeText={(raw) => {
              const cleaned = sanitizePassword(raw);
              if (cleaned !== raw) {
                setPasswordError('Password tidak boleh mengandung spasi.');
              } else if (passwordError) {
                setPasswordError(null);
              }
              setPassword(cleaned);
            }}
            status={passwordError || error ? 'error' : 'default'}
            helper={(passwordError ?? error) ?? undefined}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable accessibilityRole="link" onPress={() => router.push('/forgot-password')}>
              <ThemedText type="small" style={styles.forgot}>
                Lupa Password?
              </ThemedText>
            </Pressable>
          </View>
          <Button label="Masuk" loading={loading} onPress={handleLogin} />
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  safe: { flex: 1, paddingHorizontal: 24, gap: 32 },
  hero: { alignItems: 'center', gap: 12, marginTop: 48 },
  logo: { width: 160, height: 176 },
  form: { gap: 16 },
  forgot: { textAlign: 'center', color: Brand.text, fontFamily: FontFamily.semiBold },
  deactivated: { textAlign: 'center', color: Brand.primary, fontWeight: '700' },
});
