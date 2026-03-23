// MatchDay - Change Password Screen
// Secure form with password visibility toggles and validation

import React, { useState, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    TextInput,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react-native';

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
    accentOrange: '#FF9500',
    error: '#FF3B30',
    border: '#38383A',
    backArrow: '#C7C7CC',
};

// ============================================
// PASSWORD INPUT COMPONENT
// ============================================
interface PasswordInputProps {
    label: string;
    value: string;
    onChangeText: (text: string) => void;
    placeholder: string;
    error?: string;
}

const PasswordInput = ({
    label,
    value,
    onChangeText,
    placeholder,
    error,
}: PasswordInputProps) => {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{label}</Text>
            <View style={[styles.inputContainer, error && styles.inputError]}>
                <Lock size={20} color={COLORS.textSecondary} style={styles.inputIcon} />
                <TextInput
                    style={styles.textInput}
                    value={value}
                    onChangeText={onChangeText}
                    placeholder={placeholder}
                    placeholderTextColor={COLORS.textPlaceholder}
                    secureTextEntry={!isVisible}
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                <TouchableOpacity
                    style={styles.eyeButton}
                    onPress={() => setIsVisible(!isVisible)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                    {isVisible ? (
                        <EyeOff size={20} color={COLORS.textSecondary} />
                    ) : (
                        <Eye size={20} color={COLORS.textSecondary} />
                    )}
                </TouchableOpacity>
            </View>
            {error && <Text style={styles.errorText}>{error}</Text>}
        </View>
    );
};

// ============================================
// MAIN COMPONENT
// ============================================
export default function ChangePasswordScreen() {
    const router = useRouter();

    // Form state
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isUpdating, setIsUpdating] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const insets = useSafeAreaInsets();

    // Validation
    const isFormValid = useMemo(() => {
        return (
            currentPassword.length > 0 &&
            newPassword.length >= 6 &&
            confirmPassword.length > 0
        );
    }, [currentPassword, newPassword, confirmPassword]);

    // ============================================
    // VALIDATION & SUBMIT
    // ============================================
    const validateAndSubmit = async () => {
        const newErrors: { [key: string]: string } = {};

        // Validate current password
        if (!currentPassword) {
            newErrors.current = 'Current password is required';
        }

        // Validate new password length
        if (newPassword.length < 6) {
            newErrors.new = 'Password must be at least 6 characters';
        }

        // Validate passwords match
        if (newPassword !== confirmPassword) {
            newErrors.confirm = 'Passwords do not match';
        }

        // Check if same as current
        if (currentPassword === newPassword) {
            newErrors.new = 'New password must be different from current';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            return;
        }

        // Submit
        setIsUpdating(true);

        // Simulate API call
        await new Promise((resolve) => setTimeout(resolve, 2000));

        setIsUpdating(false);

        Alert.alert(
            'Success',
            'Password updated successfully!',
            [{ text: 'OK', onPress: () => router.back() }]
        );
    };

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
                <Text style={styles.headerTitle}>Change Password</Text>
                <View style={styles.headerButton} />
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
                    {/* Security Icon */}
                    <View style={styles.iconSection}>
                        <View style={styles.iconContainer}>
                            <ShieldCheck size={48} color={COLORS.accentOrange} />
                        </View>
                        <Text style={styles.securityText}>
                            Choose a strong password with at least 6 characters
                        </Text>
                    </View>

                    {/* Form Fields */}
                    <View style={styles.formSection}>
                        <PasswordInput
                            label="Current Password"
                            value={currentPassword}
                            onChangeText={(text) => {
                                setCurrentPassword(text);
                                setErrors((prev) => ({ ...prev, current: '' }));
                            }}
                            placeholder="Enter current password"
                            error={errors.current}
                        />

                        <PasswordInput
                            label="New Password"
                            value={newPassword}
                            onChangeText={(text) => {
                                setNewPassword(text);
                                setErrors((prev) => ({ ...prev, new: '' }));
                            }}
                            placeholder="Enter new password"
                            error={errors.new}
                        />

                        <PasswordInput
                            label="Confirm New Password"
                            value={confirmPassword}
                            onChangeText={(text) => {
                                setConfirmPassword(text);
                                setErrors((prev) => ({ ...prev, confirm: '' }));
                            }}
                            placeholder="Confirm new password"
                            error={errors.confirm}
                        />

                        {/* Password Requirements */}
                        <View style={styles.requirements}>
                            <Text style={styles.requirementsTitle}>Password Requirements:</Text>
                            <Text style={[
                                styles.requirementItem,
                                newPassword.length >= 6 && styles.requirementMet
                            ]}>
                                • At least 6 characters {newPassword.length >= 6 && '✓'}
                            </Text>
                            <Text style={[
                                styles.requirementItem,
                                newPassword === confirmPassword && confirmPassword.length > 0 && styles.requirementMet
                            ]}>
                                • Passwords match {newPassword === confirmPassword && confirmPassword.length > 0 && '✓'}
                            </Text>
                        </View>
                    </View>

                    {/* Update Button */}
                    <TouchableOpacity
                        style={[
                            styles.updateButton,
                            (!isFormValid || isUpdating) && styles.updateButtonDisabled,
                        ]}
                        onPress={validateAndSubmit}
                        disabled={!isFormValid || isUpdating}
                        activeOpacity={0.8}
                    >
                        {isUpdating ? (
                            <ActivityIndicator size="small" color={COLORS.textPrimary} />
                        ) : (
                            <Text style={styles.updateButtonText}>Update Password</Text>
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
        width: 40,
        padding: 4,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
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

    // Security Icon Section
    iconSection: {
        alignItems: 'center',
        paddingVertical: 32,
        paddingHorizontal: 40,
    },
    iconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: 'rgba(255, 149, 0, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    securityText: {
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },

    // Form Section
    formSection: {
        paddingHorizontal: 16,
    },
    inputGroup: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '500',
        color: COLORS.textSecondary,
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.inputBackground,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: COLORS.border,
        paddingHorizontal: 14,
    },
    inputError: {
        borderColor: COLORS.error,
    },
    inputIcon: {
        marginRight: 10,
    },
    textInput: {
        flex: 1,
        fontSize: 17,
        color: COLORS.textPrimary,
        paddingVertical: 14,
    },
    eyeButton: {
        padding: 6,
    },
    errorText: {
        fontSize: 13,
        color: COLORS.error,
        marginTop: 6,
    },

    // Requirements
    requirements: {
        backgroundColor: COLORS.card,
        borderRadius: 10,
        padding: 16,
        marginTop: 8,
    },
    requirementsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textSecondary,
        marginBottom: 10,
    },
    requirementItem: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginBottom: 6,
    },
    requirementMet: {
        color: COLORS.accentGreen,
    },

    // Update Button
    updateButton: {
        marginHorizontal: 16,
        marginTop: 24,
        backgroundColor: COLORS.accentOrange,
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    updateButtonDisabled: {
        opacity: 0.5,
    },
    updateButtonText: {
        fontSize: 17,
        fontWeight: '600',
        color: COLORS.textPrimary,
    },
});
