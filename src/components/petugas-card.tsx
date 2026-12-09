import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MoreHorizontal } from 'lucide-react-native';
import { Brand, FontFamily } from '@/constants/theme';
import { type Profile } from '@/utils/supabase';
import Chip from './ui/chip';

type PetugasCardProps = {
  account: Profile;
  onPressMore: (account: Profile) => void;
};

/** Petugas list row (USR-3) — Figma `38-1555`: identity block with the
 *  ••• trigger on the right. Presentational: the parent screen owns what
 *  "more" opens. Sits on the page background; the parent draws dividers. */
const PetugasCard = ({ account, onPressMore }: PetugasCardProps) => {
    return (
        <View style={styles.card}>
            <View style={styles.rowMain}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%'}}>
                    <Text style={styles.name}>{account.full_name}</Text>
                    <Chip
                        value={account.active ? 'Active' : 'Inactive'}
                        variant="muted"
                        color={account.active ? 'green' : 'red'}
                    />
                </View>
                <Text style={styles.username}>@{account.username}</Text>
                <Text style={styles.email}>{account.email}</Text>
            </View>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Aksi untuk ${account.full_name}`}
                onPress={() => onPressMore(account)}
                style={styles.moreButton}
                hitSlop={8}>
                <MoreHorizontal size={22} color={Brand.textPlaceholder} />
            </Pressable>
        </View>
    )
}

export default PetugasCard

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12,
    },
    rowMain: { gap: 2, alignItems: 'flex-start', flex: 1 },
    name: { fontFamily: FontFamily.bold, fontSize: 16, lineHeight: 22, color: Brand.text },
    username: { fontFamily: FontFamily.bold, fontSize: 13, lineHeight: 18, color: Brand.textSubtitle },
    email: { fontFamily: FontFamily.semiBold, fontSize: 13, lineHeight: 18, color: Brand.textSubtitle },
    moreButton: { padding: 8 },
})
