// MatchDay - Login Screen
// Premium design matching reference exactly

import { useState } from 'react';
import {
    View,
    StyleSheet,
    ImageBackground,
    TouchableOpacity,
    Dimensions,
    Platform,
    ActivityIndicator,
} from 'react-native';
import { Text } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import Toast from 'react-native-toast-message';
import { supabase } from '../../lib/supabase';

const { width, height } = Dimensions.get('window');

// Official Google "G" Logo with colors
const GoogleLogo = ({ size = 20 }: { size?: number }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
        />
        <Path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
        />
        <Path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
        />
        <Path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
        />
    </Svg>
);

// Apple Logo
const AppleLogo = ({ size = 20, color = '#FFFFFF' }: { size?: number; color?: string }) => (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <Path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </Svg>
);

export default function LoginScreen() {
    const [loading, setLoading] = useState<string | null>(null);

    const handleAppleLogin = () => {
        Toast.show({
            type: 'info',
            text1: 'Çok Yakında 🚀',
            text2: 'Apple ile giriş özelliği MVP sonrasında eklenecektir.',
        });
    };

    const handleGoogleLogin = () => {
        Toast.show({
            type: 'info',
            text1: 'Çok Yakında 🚀',
            text2: 'Google ile giriş özelliği MVP sonrasında eklenecektir.',
        });
    };

    const handleEmailLogin = () => {
        Toast.show({
            type: 'info',
            text1: 'Çok Yakında 🚀',
            text2: 'E-posta ile giriş özelliği MVP sonrasında eklenecektir.',
        });
    };

    // Demo account login for portfolio showcase
    const handleDemoLogin = async () => {
        setLoading('demo');
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: 'test@matchday.com',
                password: 'test123456',
            });

            if (error) {
                Toast.show({
                    type: 'error',
                    text1: 'Giriş Başarısız',
                    text2: error.message,
                });
            } else {
                Toast.show({
                    type: 'success',
                    text1: 'Hoş Geldiniz 👋',
                    text2: 'Demo hesabı ile giriş yapıldı.',
                });
                router.replace('/(tabs)');
            }
        } catch (error: any) {
            Toast.show({
                type: 'error',
                text1: 'Giriş Hatası',
                text2: error?.message || 'Bir hata oluştu. Lütfen tekrar deneyin.',
            });
        } finally {
            setLoading(null);
        }
    };

    return (
        <ImageBackground
            source={require('../../assets/images/login-bg.jpg')}
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            {/* Dark Overlay */}
            <View style={styles.overlay} />

            <SafeAreaView style={styles.safeArea}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.headerSection}>
                        <Text style={styles.heroTitle}>Relive Every Match.</Text>
                    </View>

                    {/* Spacer */}
                    <View style={styles.spacer} />

                    {/* Glassmorphism Card */}
                    <View style={styles.glassCard}>
                        {/* Apple Button */}
                        <TouchableOpacity
                            style={styles.appleButton}
                            onPress={handleAppleLogin}
                            activeOpacity={0.85}
                            disabled={loading !== null}
                        >
                            <AppleLogo size={20} color="#FFFFFF" />
                            <Text style={styles.appleButtonText}>
                                {loading === 'apple' ? 'Signing in...' : 'Sign in with Apple'}
                            </Text>
                        </TouchableOpacity>

                        {/* Google Button */}
                        <TouchableOpacity
                            style={styles.googleButton}
                            onPress={handleGoogleLogin}
                            activeOpacity={0.85}
                            disabled={loading !== null}
                        >
                            <GoogleLogo size={20} />
                            <Text style={styles.googleButtonText}>
                                {loading === 'google' ? 'Signing in...' : 'Sign in with Google'}
                            </Text>
                        </TouchableOpacity>

                        {/* Email Link */}
                        <TouchableOpacity
                            style={styles.emailLinkContainer}
                            onPress={handleEmailLogin}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.emailLinkText}>Continue with Email</Text>
                        </TouchableOpacity>

                        {/* Demo Account Quick Login */}
                        <TouchableOpacity
                            style={[styles.demoButton, loading === 'demo' && styles.demoButtonLoading]}
                            onPress={handleDemoLogin}
                            activeOpacity={0.85}
                            disabled={loading !== null}
                        >
                            {loading === 'demo' ? (
                                <>
                                    <ActivityIndicator size="small" color="#FFFFFF" />
                                    <Text style={styles.demoButtonText}>Giriş yapılıyor...</Text>
                                </>
                            ) : (
                                <Text style={styles.demoButtonText}>Demo Hesabı ile Giriş</Text>
                            )}
                        </TouchableOpacity>
                    </View>

                    <View style={styles.bottomSpacer} />
                </View>
            </SafeAreaView>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
        paddingHorizontal: 24,
        paddingBottom: 50,
    },
    headerSection: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: height * 0.08,
    },
    heroTitle: {
        fontSize: 46,
        fontWeight: '800',
        color: '#FFFFFF',
        textAlign: 'center',
        letterSpacing: -0.5,
        textShadowColor: 'rgba(0, 0, 0, 0.5)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 10,
    },
    spacer: {
        flex: 0.3,
    },
    glassCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.12)',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.18)',
        padding: 20,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 16,
            },
            android: {
                elevation: 8,
            },
        }),
    },
    appleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000000',
        borderRadius: 30,
        height: 54,
        paddingHorizontal: 20,
        gap: 12,
    },
    appleButtonText: {
        color: '#FFFFFF',
        fontSize: 17,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    googleButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 30,
        height: 54,
        paddingHorizontal: 20,
        marginTop: 12,
        gap: 12,
        // Subtle border for definition
        borderWidth: 0.5,
        borderColor: 'rgba(0, 0, 0, 0.08)',
    },
    googleButtonText: {
        color: '#1F1F1F',
        fontSize: 17,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    emailLinkContainer: {
        alignItems: 'center',
        marginTop: 24,
        paddingVertical: 8,
    },
    emailLinkText: {
        color: '#64B5F6', // Light blue like reference
        fontSize: 15,
        fontWeight: '500',
        textDecorationLine: 'underline',
    },
    demoButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#059669',
        borderRadius: 30,
        height: 54,
        paddingHorizontal: 20,
        marginTop: 16,
        gap: 8,
    },
    demoButtonLoading: {
        opacity: 0.8,
    },
    demoButtonText: {
        color: '#FFFFFF',
        fontSize: 15,
        fontWeight: '600',
        letterSpacing: 0.2,
    },
    bottomSpacer: {
        height: 20,
    },
});
