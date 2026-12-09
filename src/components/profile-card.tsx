import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Brand, FontFamily, FontPoppins } from '@/constants/theme';

interface ProfileCardProps {
    full_name: string;
    username: string;
    email: string;
    role: "admin" | "penjaga";
}

const ProfileCard: React.FC<ProfileCardProps> = ({ full_name, username, email, role }) => {
    return (
        <View style={styles.profileBox}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                    {full_name
                        .split(' ')
                        .map((w) => w[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                </Text>
            </View>
            <View style={styles.profileInfo}>
                <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', maxWidth: 120, gap: 4, borderRadius: 24, paddingHorizontal: 8, paddingVertical: 2, backgroundColor: Brand.secondaryTint }}>
                        <Text style={styles.badgeValue}>{role.charAt(0).toUpperCase() + role.slice(1)} Parkir</Text>
                    </View>
                </View>
                <Text style={styles.profileName}>{full_name}</Text>
                <Text style={styles.profileMeta}>@{username}</Text>
                <Text style={styles.profileMeta}>{email}</Text>
            </View>
        </View>
    )
}

export default ProfileCard

const styles = StyleSheet.create({
    profileBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 24,
        backgroundColor: Brand.surface,
        borderRadius: 12,
        padding: 16,
    },
    avatar: {
        width: 56,
        height: 56,
        borderRadius: 56,
        backgroundColor: Brand.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.surface },
    profileInfo: { gap: 2, paddingRight: 16, flex: 1 },
    profileName: { fontFamily: FontFamily.bold, fontSize: 16, color: Brand.text },
    profileMeta: { fontFamily: FontFamily.bold, fontSize: 14, color: Brand.textPlaceholder },
    badgeValue: { fontFamily: FontPoppins.bold, fontSize: 12, color: Brand.secondary },
})