// MatchDay - Custom Tab Bar
// 5-Tab Glassmorphism layout: Home, Feed, [Log], Search, Profile

import React from 'react';
import { View, StyleSheet, TouchableOpacity, Dimensions, Platform } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import Svg, { Path, Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { useSearchActive } from '../providers/SearchActiveProvider';

// Dimensions
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TAB_BAR_WIDTH = SCREEN_WIDTH - 48;
const TAB_BAR_HEIGHT = 75;
const CENTER_BUTTON_SIZE = 56;
const CORNER_RADIUS = 24;

// Home icon
const HomeIcon = ({ color }: { color: string }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <Path
            d="M3 10.5L12 3L21 10.5"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path
            d="M5 9.5V19C5 19.5523 5.44772 20 6 20H9.5V14.5C9.5 14.2239 9.72386 14 10 14H14C14.2761 14 14.5 14.2239 14.5 14.5V20H18C18.5523 20 19 19.5523 19 19V9.5"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    </Svg>
);

// Feed icon (newspaper/list style)
const FeedIcon = ({ color }: { color: string }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <Path
            d="M4 4h16v16H4V4z"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
        />
        <Path
            d="M4 10h16M10 4v16"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

// Search icon
const SearchIcon = ({ color }: { color: string }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={2} />
        <Path
            d="M21 21l-4.35-4.35"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

// Profile icon
const ProfileIcon = ({ color }: { color: string }) => (
    <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={2} />
        <Path
            d="M5 20C5 16.134 8.13401 13 12 13C15.866 13 19 16.134 19 20"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
        />
    </Svg>
);

// Plus icon
const PlusIcon = () => (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Path
            d="M12 5V19M5 12H19"
            stroke="#1a1a1a"
            strokeWidth={2.5}
            strokeLinecap="round"
        />
    </Svg>
);

export default function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const { isSearchActive: searchFocused } = useSearchActive();

    // Hide tab bar on log screen or when search is actively focused
    const currentRoute = state.routes[state.index]?.name;
    if (currentRoute === 'log' || searchFocused) {
        return null;
    }

    const handleNavigation = (routeName: string) => {
        navigation.navigate(routeName);
    };

    const isHomeActive = currentRoute === 'index';
    const isFeedActive = currentRoute === 'feed';
    const isSearchActive = currentRoute === 'search';
    const isProfileActive = currentRoute === 'profile';

    const activeColor = 'rgba(255,255,255,0.9)';
    const inactiveColor = 'rgba(255,255,255,0.4)';

    return (
        <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={styles.container}>
                {/* GLASS BACKGROUND - This is the key to glassmorphism */}
                <View style={styles.glassContainer}>
                    <BlurView
                        intensity={80}
                        tint="dark"
                        style={StyleSheet.absoluteFill}
                    />
                    {/* Subtle tint overlay */}
                    <View style={styles.glassTint} />
                    {/* Top edge highlight for glass effect */}
                    <View style={styles.glassHighlight} />
                </View>

                {/* Border overlay */}
                <View style={styles.borderOverlay} />

                {/* Tab Buttons - 5 slots with center for Log button */}
                <View style={styles.tabsRow}>
                    {/* Left Side: Home + Feed */}
                    <TouchableOpacity
                        style={styles.tabButton}
                        onPress={() => handleNavigation('index')}
                        activeOpacity={0.7}
                    >
                        <HomeIcon color={isHomeActive ? activeColor : inactiveColor} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.tabButton}
                        onPress={() => handleNavigation('feed')}
                        activeOpacity={0.7}
                    >
                        <FeedIcon color={isFeedActive ? activeColor : inactiveColor} />
                    </TouchableOpacity>

                    {/* CENTER SPACE for + button */}
                    <View style={styles.centerSpace} />

                    {/* Right Side: Search + Profile */}
                    <TouchableOpacity
                        style={styles.tabButton}
                        onPress={() => handleNavigation('search')}
                        activeOpacity={0.7}
                    >
                        <SearchIcon color={isSearchActive ? activeColor : inactiveColor} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.tabButton}
                        onPress={() => handleNavigation('profile')}
                        activeOpacity={0.7}
                    >
                        <ProfileIcon color={isProfileActive ? activeColor : inactiveColor} />
                    </TouchableOpacity>
                </View>

                {/* Center Button */}
                <View style={styles.centerButtonWrapper}>
                    <TouchableOpacity
                        style={styles.centerButton}
                        onPress={() => handleNavigation('log')}
                        activeOpacity={0.85}
                    >
                        <PlusIcon />
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        alignItems: 'center',
        paddingHorizontal: 24,
    },
    container: {
        width: TAB_BAR_WIDTH,
        height: TAB_BAR_HEIGHT,
        position: 'relative',
    },
    // TRUE GLASSMORPHISM
    glassContainer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: CORNER_RADIUS,
        overflow: 'hidden', // Critical for blur clipping
        // Shadow for depth
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.35,
                shadowRadius: 16,
            },
            android: {
                elevation: 12,
            },
        }),
    },
    glassTint: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(50, 55, 65, 0.45)', // Very translucent tint
    },
    glassHighlight: {
        position: 'absolute',
        top: 0,
        left: CORNER_RADIUS,
        right: CORNER_RADIUS,
        height: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
    },
    borderOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderRadius: CORNER_RADIUS,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    tabsRow: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
    },
    tabButton: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
    },
    centerSpace: {
        width: CENTER_BUTTON_SIZE + 24,
    },
    centerButtonWrapper: {
        position: 'absolute',
        top: (TAB_BAR_HEIGHT - CENTER_BUTTON_SIZE) / 2,
        left: (TAB_BAR_WIDTH - CENTER_BUTTON_SIZE) / 2,
        width: CENTER_BUTTON_SIZE,
        height: CENTER_BUTTON_SIZE,
    },
    centerButton: {
        width: CENTER_BUTTON_SIZE,
        height: CENTER_BUTTON_SIZE,
        borderRadius: CENTER_BUTTON_SIZE / 2,
        backgroundColor: 'rgba(220, 225, 235, 0.95)',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.4)',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 8,
            },
            android: {
                elevation: 6,
            },
        }),
    },
});
