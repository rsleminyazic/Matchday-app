// MatchDay - Team Logo Component
// Displays team crest with fallback

import React, { memo } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';

interface TeamLogoProps {
    uri: string;
    size?: number;
    acronym?: string;
}

export const TeamLogo = memo(({ uri, size = 52, acronym }: TeamLogoProps) => (
    <View style={[styles.container, { width: size, height: size, borderRadius: size / 2 }]}>
        {uri ? (
            <Image
                source={{ uri }}
                style={{ width: size, height: size }}
                resizeMode="contain"
            />
        ) : (
            <View style={[styles.placeholder, { width: size, height: size, borderRadius: size / 2 }]}>
                <Text style={[styles.placeholderText, { fontSize: size * 0.35 }]}>
                    {acronym || '?'}
                </Text>
            </View>
        )}
    </View>
));

TeamLogo.displayName = 'TeamLogo';

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        backgroundColor: '#2A2A2A',
    },
    placeholder: {
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#333',
    },
    placeholderText: {
        color: '#666',
        fontWeight: '600',
    },
});
