// MatchDay - Edit Profile Screen
// Form for updating user profile information with Supabase integration

import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Image,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronLeft, Check } from 'lucide-react-native';
import { useAuth } from '../../providers/AuthProvider';
import { supabase } from '../../lib/supabase';
import { Avatar } from '../../components/shared/Avatar';

// ============================================
// DESIGN TOKENS
// ============================================
const COLORS = {
    background: '#121212',
    card: '#1C1C1E',
    inputBackground: '#2C2C2E',
    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E93',
    textPlaceholder: '#636366',
    accent: '#0A84FF',
    accentGreen: '#30D158',
    border: '#38383A',
    overlay: 'rgba(0,0,0,0.5)',
    backArrow: '#C7C7CC',
};

// ============================================
// MAIN COMPONENT
// ============================================
export default function EditProfileScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user, profile, loading: authLoading, updateProfile, refreshProfile } = useAuth();

    // Form state
    const [avatarUri, setAvatarUri] = useState<string | null>(null);
    const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null); // Local picked image
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');
    const [bio, setBio] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    // ============================================
    // INITIALIZE FORM FROM PROFILE
    // ============================================
    useEffect(() => {
        if (profile) {
            setFullName(profile.full_name || '');
            setUsername(profile.username || '');
            setBio(profile.bio || '');
            setAvatarUri(profile.avatar_url);
        }
    }, [profile]);

    // ============================================
    // IMAGE PICKER
    // ============================================
    const pickImage = async () => {
        // Request permission
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (status !== 'granted') {
            Alert.alert(
                'Permission Required',
                'Please grant camera roll permissions to change your photo.',
                [{ text: 'OK' }]
            );
            return;
        }

        // Launch picker
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setNewAvatarUri(result.assets[0].uri);
        }
    };

    // ============================================
    // UPLOAD AVATAR TO SUPABASE STORAGE
    // ============================================
    const uploadAvatar = async (uri: string): Promise<string | null> => {
        try {
            if (!user?.id) return null;

            // Convert URI to blob using fetch
            const response = await fetch(uri);
            const blob = await response.blob();

            // Convert blob to arraybuffer
            const arrayBuffer = await new Response(blob).arrayBuffer();

            // Generate unique filename
            const timestamp = Date.now();
            const fileExt = 'jpg';
            const filePath = `${user.id}/${timestamp}.${fileExt}`;

            // Upload to Supabase Storage
            const { data, error } = await supabase.storage
                .from('avatars')
                .upload(filePath, arrayBuffer, {
                    contentType: 'image/jpeg',
                    upsert: true,
                });

            if (error) {
                console.error('Upload error:', error);
                throw error;
            }

            // Get public URL
            const { data: urlData } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            return urlData.publicUrl;
        } catch (error) {
            console.error('Error uploading avatar:', error);
            Alert.alert('Upload Error', 'Failed to upload image. Please try again.');
            return null;
        }
    };

    // ============================================
    // SAVE HANDLER
    // ============================================
    const handleSave = async () => {
        if (!user?.id) {
            Alert.alert('Error', 'You must be logged in to update your profile.');
            return;
        }

        setIsSaving(true);

        try {
            let finalAvatarUrl = avatarUri;

            // Upload new avatar if selected
            if (newAvatarUri) {
                const uploadedUrl = await uploadAvatar(newAvatarUri);
                if (uploadedUrl) {
                    finalAvatarUrl = uploadedUrl;
                }
            }

            // Update profile in Supabase
            const { error } = await updateProfile({
                full_name: fullName.trim() || null,
                username: username.trim() || null,
                bio: bio.trim() || null,
                avatar_url: finalAvatarUrl,
            });

            if (error) {
                throw error;
            }

            // Success
            Alert.alert('Success', 'Profile updated successfully!', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error: any) {
            console.error('Save error:', error);
            Alert.alert('Error', error.message || 'Failed to save profile. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    // Display avatar (new picked image or existing)
    const displayAvatar = newAvatarUri || avatarUri;

    // ============================================
    // LOADING STATE
    // ============================================
    if (authLoading) {
        return (
            <View style={[styles.container, styles.loadingContainer]}>
                <ActivityIndicator size="large" color={COLORS.accent} />
            </View>
        );
    }

    // ============================================
    // RENDER
    // ============================================
    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    style={styles.headerButton}
                    onPress={() => router.back()}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    <ChevronLeft size={28} color={COLORS.backArrow} />
                </TouchableOpacity>

                <Text style={styles.headerTitle}>Edit Profile</Text>

                <TouchableOpacity
                    style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                    onPress={handleSave}
                    disabled={isSaving}
                >
                    {isSaving ? (
                        <ActivityIndicator size="small" color={COLORS.textPrimary} />
                    ) : (
                        <Check size={24} color={COLORS.accentGreen} />
                    )}
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                style={styles.keyboardView}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Avatar Section */}
                    <View style={styles.avatarSection}>
                        <TouchableOpacity
                            style={styles.avatarContainer}
                            onPress={pickImage}
                            activeOpacity={0.8}
                        >
                            {displayAvatar ? (
                                <Image
                                    source={{ uri: displayAvatar }}
                                    style={styles.avatar}
                                />
                            ) : (
                                <Avatar
                                    name={fullName || username || 'User'}
                                    size={120}
                                />
                            )}
                            <View style={styles.cameraOverlay}>
                                <Camera size={24} color={COLORS.textPrimary} />
                            </View>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={pickImage}>
                            <Text style={styles.changePhotoText}>Change Photo</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Form Fields */}
                    <View style={styles.formSection}>
                        {/* Full Name */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Name</Text>
                            <TextInput
                                style={styles.textInput}
                                value={fullName}
                                onChangeText={setFullName}
                                placeholder="Your name"
                                placeholderTextColor={COLORS.textPlaceholder}
                                autoCapitalize="words"
                            />
                        </View>

                        {/* Username */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Username</Text>
                            <TextInput
                                style={styles.textInput}
                                value={username}
                                onChangeText={setUsername}
                                placeholder="@username"
                                placeholderTextColor={COLORS.textPlaceholder}
                                autoCapitalize="none"
                                autoCorrect={false}
                            />
                        </View>

                        {/* Bio */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Bio</Text>
                            <TextInput
                                style={[styles.textInput, styles.bioInput]}
                                value={bio}
                                onChangeText={(text) => setBio(text.slice(0, 150))}
                                placeholder="Tell us about yourself..."
                                placeholderTextColor={COLORS.textPlaceholder}
                                multiline
                                numberOfLines={4}
                                textAlignVertical="top"
                            />
                            <Text style={styles.charCount}>{bio.length}/150</Text>
                        </View>
                    </View>

                    {/* Bottom Save Button */}
                    <TouchableOpacity
                        style={[styles.bottomSaveButton, isSaving && styles.saveButtonDisabled]}
                        onPress={handleSave}
                        disabled={isSaving}
                        activeOpacity={0.8}
                    >
                        {isSaving ? (
                            <ActivityIndicator size="small" color={COLORS.textPrimary} />
                        ) : (
                            <Text style={styles.bottomSaveText}>Save Changes</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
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
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: COLORS.border,
    },
    headerButton: {
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
    saveButton: {
        padding: 4,
    },
    saveButtonDisabled: {
        opacity: 0.5,
    },
    keyboardView: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
    },

    // Avatar Section
    avatarSection: {
        alignItems: 'center',
        paddingVertical: 32,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 12,
    },
    avatar: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: COLORS.card,
    },
    cameraOverlay: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: COLORS.accent,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: COLORS.background,
    },
    changePhotoText: {
        fontSize: 15,
        fontWeight: '600',
        color: COLORS.accent,
    },

    // Form Section
    formSection: {
        paddingHorizontal: 16,
    },
    inputGroup: {
        marginBottom: 24,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    textInput: {
        backgroundColor: COLORS.inputBackground,
        borderRadius: 10,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 17,
        color: COLORS.textPrimary,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    bioInput: {
        height: 100,
        paddingTop: 14,
    },
    charCount: {
        fontSize: 12,
        color: COLORS.textSecondary,
        textAlign: 'right',
        marginTop: 6,
    },

    // Bottom Save Button
    bottomSaveButton: {
        marginHorizontal: 16,
        marginTop: 16,
        backgroundColor: COLORS.accentGreen,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bottomSaveText: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
});
