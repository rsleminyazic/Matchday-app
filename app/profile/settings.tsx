// MatchDay - Settings Screen
// iOS-style Inset Grouped Settings

import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Switch,
    StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    User,
    Key,
    Lock,
    Bell,
    Moon,
    Globe,
    HelpCircle,
    Info,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { usePreferences } from '../../hooks/usePreferences';

// ============================================
// DESIGN TOKENS (iOS Dark Mode)
// ============================================
const COLORS = {
    background: '#121212',
    cardBackground: '#1C1C1E',
    separator: '#38383A',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    chevron: '#8E8E93',
    switchTrack: '#4CD964',
    dangerText: '#FF3B30',
    link: '#0A84FF',
    backArrow: '#C7C7CC',
};

const ICON_BACKGROUNDS = {
    blue: '#0A84FF',
    orange: '#FF9500',
    purple: '#AF52DE',
    red: '#FF3B30',
    gray: '#8E8E93',
    green: '#30D158',
};

// ============================================
// ICON MAPPING
// ============================================
const ICON_MAP = {
    'person': User,
    'key': Key,
    'lock-closed': Lock,
    'notifications': Bell,
    'moon': Moon,
    'globe': Globe,
    'help-circle': HelpCircle,
    'information-circle': Info,
} as const;

type IconName = keyof typeof ICON_MAP;

// ============================================
// ICON COMPONENT
// ============================================
interface SettingsIconProps {
    name: IconName;
    backgroundColor: string;
}

const SettingsIcon = ({ name, backgroundColor }: SettingsIconProps) => {
    const IconComponent = ICON_MAP[name];
    return (
        <View style={[styles.iconContainer, { backgroundColor }]}>
            <IconComponent size={18} color="#FFFFFF" />
        </View>
    );
};

// ============================================
// SETTINGS ITEM COMPONENT
// ============================================
interface SettingsItemProps {
    icon: IconName;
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
                <SettingsIcon name={icon} backgroundColor={iconBg} />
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
    children: React.ReactNode;
}

const SettingsSection = ({ title, children }: SettingsSectionProps) => (
    <View style={styles.sectionWrapper}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionCard}>{children}</View>
    </View>
);

// ============================================
// MAIN SETTINGS SCREEN
// ============================================
export default function SettingsScreen() {
    const router = useRouter();
    const {
        notificationsEnabled,
        darkModeEnabled,
        setNotificationsEnabled,
        setDarkModeEnabled,
    } = usePreferences();
    const insets = useSafeAreaInsets();

    const handleBack = () => {
        router.back();
    };

    const handleLogOut = () => {
        // TODO: Implement logout logic
        console.log('Log out pressed');
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={handleBack}
                    style={styles.backButton}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <ChevronLeft size={28} color={COLORS.backArrow} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Settings</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >

                {/* Account Section */}
                <SettingsSection title="ACCOUNT">
                    <SettingsItem
                        icon="person"
                        iconBg={ICON_BACKGROUNDS.blue}
                        label="Edit Profile"
                        onPress={() => router.push('/profile/edit' as any)}
                    />
                    <SettingsItem
                        icon="key"
                        iconBg={ICON_BACKGROUNDS.orange}
                        label="Change Password"
                        onPress={() => router.push('/profile/security' as any)}
                    />
                    <SettingsItem
                        icon="lock-closed"
                        iconBg={ICON_BACKGROUNDS.purple}
                        label="Privacy"
                        onPress={() => router.push('/profile/privacy' as any)}
                        isLastItem
                    />
                </SettingsSection>

                {/* Preferences Section */}
                <SettingsSection title="PREFERENCES">
                    <SettingsItem
                        icon="notifications"
                        iconBg={ICON_BACKGROUNDS.red}
                        label="Notifications"
                        hasSwitch
                        switchValue={notificationsEnabled}
                        onSwitchChange={setNotificationsEnabled}
                    />
                    <SettingsItem
                        icon="moon"
                        iconBg={ICON_BACKGROUNDS.gray}
                        label="Dark Mode"
                        hasSwitch
                        switchValue={darkModeEnabled}
                        onSwitchChange={setDarkModeEnabled}
                    />
                    <SettingsItem
                        icon="globe"
                        iconBg={ICON_BACKGROUNDS.blue}
                        label="Language"
                        value="English"
                        onPress={() => { }}
                        isLastItem
                    />
                </SettingsSection>

                {/* Support Section */}
                <SettingsSection title="SUPPORT">
                    <SettingsItem
                        icon="help-circle"
                        iconBg={ICON_BACKGROUNDS.green}
                        label="Help Center"
                        onPress={() => router.push('/profile/help' as any)}
                    />
                    <SettingsItem
                        icon="information-circle"
                        iconBg={ICON_BACKGROUNDS.gray}
                        label="About App"
                        onPress={() => router.push('/profile/about' as any)}
                        isLastItem
                    />
                </SettingsSection>

                {/* Danger Zone */}
                <SettingsSection title="DANGER ZONE">
                    <TouchableOpacity
                        style={styles.logoutButton}
                        activeOpacity={0.6}
                        onPress={handleLogOut}
                    >
                        <Text style={styles.logoutText}>Log Out</Text>
                    </TouchableOpacity>
                </SettingsSection>

                {/* Version Info */}
                <Text style={styles.versionText}>VERSION 3.1.2</Text>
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
    pageTitle: {
        fontSize: 34,
        fontWeight: '700',
        color: COLORS.textPrimary,
        marginBottom: 20,
        marginTop: 4,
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
        fontSize: 17,
        color: COLORS.textSecondary,
        marginRight: 6,
    },
    separator: {
        position: 'absolute',
        bottom: 0,
        left: 60,
        right: 0,
        height: StyleSheet.hairlineWidth,
        backgroundColor: COLORS.separator,
    },
    logoutButton: {
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoutText: {
        fontSize: 17,
        color: COLORS.dangerText,
        fontWeight: '400',
    },
    versionText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginTop: 8,
        letterSpacing: 0.5,
    },
});
