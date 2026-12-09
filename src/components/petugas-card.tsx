import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Brand, FontFamily } from '@/constants/theme';
import { type Profile } from '@/utils/supabase';

type PetugasCardProps = {
  account: Profile;
  /** Disables the activate/deactivate action while a request runs. */
  busy?: boolean;
  onRename: (account: Profile) => void;
  onReset: (account: Profile) => void;
  onToggleActive: (account: Profile) => void;
};

/** Petugas list card (USR-3) — identity, status badge, and row actions.
 *  Presentational only: the parent screen owns what the actions do. */
const PetugasCard = ({ account, busy = false, onRename, onReset, onToggleActive }: PetugasCardProps) => {
    return (
        <View style={styles.card}>
            <View style={styles.rowMain}>
                <Text style={styles.name}>{account.full_name}</Text>
                <Text style={styles.username}>@{account.username}</Text>
                <View
                    style={[styles.badge, { backgroundColor: account.active ? '#E7F6EE' : '#FDECEC' }]}>
                    <Text style={[styles.badgeText, { color: account.active ? Brand.success : Brand.primary }]}>
                        {account.role === 'admin' ? 'Admin' : account.active ? 'Aktif' : 'Non-aktif'}
                    </Text>
                </View>
            </View>
            <View style={styles.actions}>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => onRename(account)}>
                    <Text style={styles.actionText}>Ubah Nama</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => onReset(account)}>
                    <Text style={styles.actionText}>Reset Password</Text>
                </Pressable>
                {account.role !== 'admin' ? (
                    <Pressable
                        accessibilityRole="button"
                        disabled={busy}
                        onPress={() => onToggleActive(account)}>
                        <Text style={[styles.actionText, { color: Brand.primary }]}>
                            {account.active ? 'Non-aktifkan' : 'Aktifkan'}
                        </Text>
                    </Pressable>
                ) : null}
            </View>
        </View>
    )
}

export default PetugasCard

const styles = StyleSheet.create({
    card: {
        backgroundColor: Brand.surface,
        borderRadius: 12,
        padding: 16,
        gap: 8,
    },
    rowMain: { gap: 2, alignItems: 'flex-start' },
    name: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.text },
    username: { fontFamily: FontFamily.regular, fontSize: 13, color: Brand.textPlaceholder },
    badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2, marginTop: 4 },
    badgeText: { fontFamily: FontFamily.semiBold, fontSize: 11 },
    actions: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
    actionText: { fontFamily: FontFamily.semiBold, fontSize: 13, color: Brand.secondary },
})
