// MatchDay - Root Layout
// Main navigation structure with Stack containing Tabs and modal routes

import { Stack } from 'expo-router';
import { View, StatusBar } from 'react-native';
import { ThemeProvider, DarkTheme } from '@react-navigation/native';
import { AuthProvider } from '../providers/AuthProvider';
import { AppToast } from '../components/CustomToast';

// Custom dark theme with dark gray background matching screens
const MatchDayDarkTheme = {
    ...DarkTheme,
    colors: {
        ...DarkTheme.colors,
        background: '#121212',
        card: '#121212',
        border: '#1C1C1E',
    },
};

// Shared screen options for dark mode
const darkScreenOptions = {
    headerShown: false,
    contentStyle: { backgroundColor: '#121212' },
    animation: 'slide_from_right' as const,
};

export default function RootLayout() {
    return (
        <AuthProvider>
            <ThemeProvider value={MatchDayDarkTheme}>
                <View style={{ flex: 1, backgroundColor: '#121212' }}>
                    <StatusBar barStyle="light-content" backgroundColor="#121212" />
                    <Stack
                        screenOptions={{
                            headerShown: false,
                            contentStyle: { backgroundColor: '#121212' },
                        }}
                    >
                        <Stack.Screen name="(auth)" />
                        <Stack.Screen name="(tabs)" />
                        <Stack.Screen
                            name="notifications"
                            options={darkScreenOptions}
                        />
                        <Stack.Screen
                            name="profile"
                            options={darkScreenOptions}
                        />
                    </Stack>
                    <AppToast />
                </View>
            </ThemeProvider>
        </AuthProvider>
    );
}

