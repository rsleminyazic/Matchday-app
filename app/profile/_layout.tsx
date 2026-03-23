// MatchDay - Profile Stack Layout
// Handles navigation for profile sub-screens (badges, network, settings, etc.)

import { Stack } from 'expo-router';

export default function ProfileStackLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                animation: 'slide_from_right',
                contentStyle: { backgroundColor: '#121212' },
            }}
        >
            <Stack.Screen name="badges" />
            <Stack.Screen name="network" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="edit" />
            <Stack.Screen name="security" />
            <Stack.Screen name="help" />
            <Stack.Screen name="about" />
            <Stack.Screen name="privacy" />
            <Stack.Screen name="blocked" />
            <Stack.Screen name="comments" />
            <Stack.Screen name="mentions" />
            <Stack.Screen name="users" />
            <Stack.Screen name="user/[id]" />
        </Stack>
    );
}
