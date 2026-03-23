// MatchDay - Privacy Settings Screen
// Granular privacy controls with modern iOS-style design

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
    Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
    ChevronLeft,
    ChevronRight,
    Lock,
    Eye,
    MessageCircle,
    AtSign,
    Users,
    ShieldOff,
} from 'lucide-react-native';

// ============================================
// DESIGN TOKENS (iOS Dark Mode - Matching Settings)
// ============================================
const COLORS = {
    background: '#121212',
    cardBackground: '#1C1C1E',
    separator: '#38383A',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    chevron: '#8E8E93',
    switchTrack: '#30D158',
    backArrow: '#C7C7CC',
};

const ICON_BACKGROUNDS = {
    blue: '#0A84FF',
    orange: '#FF9500',
    purple: '#AF52DE',
    red: '#FF3B30',
    gray: '#8E8E93',
    green: '#30D158',
    pink: '#FF2D55',
};

// ============================================
// ICON COMPONENT
// ============================================
interface SettingsIconProps {
    icon: React.ReactNode;
    backgroundColor: string;
}

const SettingsIcon = ({ icon, backgroundColor }: SettingsIconProps) => (
    <View style={[styles.iconContainer, { backgroundColor }]}>
        {icon}
    </View>
);

// ============================================
// SETTINGS ITEM COMPONENT
// ============================================
interface SettingsItemProps {
    icon: React.ReactNode;
    iconBg: string;
    label: string;
    value?: string;
    hasSwitch?: boolean;
    switchValue?: boolean;
    onSwitchChange?: (value: boolean) => void;
    onPress?: () => void;
    isLastItem?: boolean;
}

const SettingsItem = ({
    icon,
    iconBg,
    label,
    value,
    hasSwitch,
    switchValue,
    onSwitchChange,
    onPress,
    isLastItem = false,
}: SettingsItemProps) => {
    const content = (
        <View style={styles.itemContainer}>
            <View style={styles.itemLeft}>
                <SettingsIcon icon={icon} backgroundColor={iconBg} />
                <Text style={styles.itemLabel}>{label}</Text>
            </View>
            <View style={styles.itemRight}>
                {hasSwitch ? (
                    <Switch
                        value={switchValue}
                        onValueChange={onSwitchChange}
                        trackColor={{ false: '#39393D', true: COLORS.switchTrack }}
                        thumbColor="#FFFFFF"
                        ios_backgroundColor="#39393D"
                    />
                ) : (
                    <>
                        {value && <Text style={styles.itemValue}>{value}</Text>}
                        <ChevronRight size={20} color={COLORS.chevron} />
                    </>
                )}
            </View>
            {!isLastItem && <View style={styles.separator} />}
        </View>
    );

    if (hasSwitch) {
        return content;
    }

    return (
        <TouchableOpacity activeOpacity={0.6} onPress={onPress}>
            {content}
        </TouchableOpacity>
    );
};

// ============================================
// SETTINGS SECTION COMPONENT
// ============================================
interface SettingsSectionProps {
    title: string;
    footer?: string;
    children: React.ReactNode;
}

const SettingsSection = ({ title, footer, children }: SettingsSectionProps) => (
    <View style={styles.sectionWrapper}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionCard}>{children}</View>
        {footer && <Text style={styles.sectionFooter}>{footer}</Text>}
    </View>
);

// ============================================
// MAIN COMPONENT
// ============================================
export default function PrivacySettingsScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();

    // Privacy state
    const [isPrivateAccount, setIsPrivateAccount] = useState(false);
    const [showActivityStatus, setShowActivityStatus] = useState(true);
    const [syncContacts, setSyncContacts] = useState(false);

    // Mock values for link items
    const [commentsAllowed, setCommentsAllowed] = useState('Everyone');
    const [mentionsAllowed, setMentionsAllowed] = useState('Everyone');

    // Handle Sync Contacts toggle with permission alert
    const handleToggleContacts = (newValue: boolean) => {
        if (newValue) {
            // User trying to turn ON - show permission dialog
            Alert.alert(
                'Allow Access',
                'MatchDay wants to access your contacts to help you find friends.',
                [
                    {
                        text: 'Cancel',
                        style: 'cancel',
                    },
                    {
                        text: 'Allow',
                        onPress: () => setSyncContacts(true),
                    },
                ]
            );
        } else {
            // User turning OFF - update immediately
            setSyncContacts(false);
        }
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.back()}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <ChevronLeft size={28} color={COLORS.backArrow} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Privacy</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Account Privacy Section */}
                <SettingsSection
                    title="ACCOUNT PRIVACY"
                    footer="When your account is private, only people you approve can see your match logs and activity. Your existing followers won't be affected."
                >
                    <SettingsItem
                        icon={<Lock size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.blue}
                        label="Private Account"
                        hasSwitch
                        switchValue={isPrivateAccount}
                        onSwitchChange={setIsPrivateAccount}
                    />
                    <SettingsItem
                        icon={<Eye size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.green}
                        label="Show Activity Status"
                        hasSwitch
                        switchValue={showActivityStatus}
                        onSwitchChange={setShowActivityStatus}
                        isLastItem
                    />
                </SettingsSection>

                {/* Interactions Section */}
                <SettingsSection
                    title="INTERACTIONS"
                    footer="Control who can interact with your content. Limiting interactions can help reduce unwanted messages."
                >
                    <SettingsItem
                        icon={<MessageCircle size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.purple}
                        label="Comments"
                        value={commentsAllowed}
                        onPress={() => router.push('/profile/comments' as any)}
                    />
                    <SettingsItem
                        icon={<AtSign size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.orange}
                        label="Mentions & Tags"
                        value={mentionsAllowed}
                        onPress={() => router.push('/profile/mentions' as any)}
                        isLastItem
                    />
                </SettingsSection>

                {/* Data & Discovery Section */}
                <SettingsSection
                    title="DATA & DISCOVERY"
                    footer="Syncing contacts helps you find your friends on MatchDay."
                >
                    <SettingsItem
                        icon={<Users size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.pink}
                        label="Sync Contacts"
                        hasSwitch
                        switchValue={syncContacts}
                        onSwitchChange={handleToggleContacts}
                        isLastItem
                    />
                </SettingsSection>

                {/* Safety Section */}
                <SettingsSection title="SAFETY">
                    <SettingsItem
                        icon={<ShieldOff size={18} color="#FFFFFF" />}
                        iconBg={ICON_BACKGROUNDS.red}
                        label="Blocked Accounts"
                        onPress={() => router.push('/profile/blocked' as any)}
                        isLastItem
                    />
                </SettingsSection>
            </ScrollView>
        </View>
    );
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.separator,
    },
    backButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    headerSpacer: {
        width: 36,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingHorizontal: 16,
        paddingTop: 20,
        paddingBottom: 40,
    },
    sectionWrapper: {
        marginBottom: 28,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginBottom: 6,
        marginLeft: 16,
        letterSpacing: 0.5,
        textTransform: 'uppercase',
    },
    sectionCard: {
        backgroundColor: COLORS.cardBackground,
        borderRadius: 10,
        overflow: 'hidden',
    },
    sectionFooter: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 8,
        marginHorizontal: 16,
        lineHeight: 18,
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 11,
        paddingHorizontal: 14,
        minHeight: 44,
        position: 'relative',
    },
    itemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    itemRight: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 28,
        height: 28,
        borderRadius: 6,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    itemLabel: {
        fontSize: 16,
        color: COLORS.textPrimary,
    },
    itemValue: {
        fontSize: 16,
        color: COLORS.textSecondary,
        marginRight: 6,
    },
    separator: {
        position: 'absolute',
        bottom: 0,
        left: 54,
        right: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.separator,
    },
});
