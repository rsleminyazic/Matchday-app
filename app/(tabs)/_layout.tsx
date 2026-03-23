// MatchDay - Tabs Layout
// Tab navigator with custom floating tab bar

import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import CustomTabBar from '../../components/CustomTabBar';
import { SearchActiveProvider } from '../../providers/SearchActiveProvider';

export default function TabsLayout() {
    return (
        <SearchActiveProvider>
            <View style={{ flex: 1, backgroundColor: '#121212' }}>
                <Tabs
                    screenOptions={{
                        headerShown: false,
                    }}
                    tabBar={(props) => <CustomTabBar {...props} />}
                >
                    <Tabs.Screen
                        name="index"
                        options={{
                            title: 'Home',
                        }}
                    />
                    <Tabs.Screen
                        name="feed"
                        options={{
                            title: 'Feed',
                        }}
                    />
                    <Tabs.Screen
                        name="log"
                        options={{
                            title: 'Log',
                            tabBarStyle: { display: 'none' },
                        }}
                    />
                    <Tabs.Screen
                        name="search"
                        options={{
                            title: 'Search',
                        }}
                    />
                    <Tabs.Screen
                        name="profile"
                        options={{
                            title: 'Profile',
                        }}
                    />
                </Tabs>
            </View>
        </SearchActiveProvider>
    );
}

