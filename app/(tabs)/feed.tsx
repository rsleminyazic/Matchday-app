import React, { useCallback, useState, memo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    TouchableOpacity,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FeedPost } from '../../stores/feedStore';
import { useFeedLogic } from '../../hooks/useFeedLogic';
import { SocialFeedCard } from '../../components/feed/SocialFeedCard';
import { PostOptionsBottomSheet } from '../../components/feed/PostOptionsBottomSheet';
import { useAuth } from '../../providers/AuthProvider';
import { router } from 'expo-router';
import Toast from 'react-native-toast-message';

// ============ COLORS ============
const COLORS = {
    background: '#0A0A0A',
    card: '#161616',
    textWhite: '#FFFFFF',
    textGray: '#9A9A9A',
    primary: '#4C7F49',
    border: 'rgba(255,255,255,0.08)',
};

// Memoized separator to avoid inline function re-renders
const ItemSeparator = memo(() => <View style={{ height: 12 }} />);
ItemSeparator.displayName = 'ItemSeparator';

// Stable keyExtractor
const keyExtractor = (item: FeedPost) => item.id;

// ============ EMPTY STATE ============
const EmptyFeed = memo(() => (
    <View style={styles.emptyContainer}>
        <Text style={styles.emptyTitle}>Your feed is empty!</Text>
        <Text style={styles.emptySubtitle}>
            Follow people or log a match to see posts here.
        </Text>
        <View style={styles.emptyButtons}>
            <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push('/search')}
                activeOpacity={0.7}
            >
                <Text style={styles.emptyButtonText}>Find People</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.emptyButton, styles.emptyButtonPrimary]}
                onPress={() => router.push('/(tabs)/log')}
                activeOpacity={0.7}
            >
                <Text style={[styles.emptyButtonText, styles.emptyButtonTextPrimary]}>Log a Match</Text>
            </TouchableOpacity>
        </View>
    </View>
));
EmptyFeed.displayName = 'EmptyFeed';

// ============ MAIN SCREEN ============
export default function FeedScreen() {
    const { user } = useAuth();
    const { feed, isLoading, refresh, toggleLike, toggleSave, hidePost, blockUser } = useFeedLogic();

    // Bottom sheet state
    const [selectedPost, setSelectedPost] = useState<FeedPost | null>(null);
    const [sheetVisible, setSheetVisible] = useState(false);

    const handleMore = useCallback((post: FeedPost) => {
        setSelectedPost(post);
        setSheetVisible(true);
    }, []);

    const renderItem = useCallback(({ item }: { item: FeedPost }) => (
        <SocialFeedCard
            post={item}
            currentUserId={user?.id}
            onLike={toggleLike}
            onSave={toggleSave}
            onMore={handleMore}
        />
    ), [toggleLike, toggleSave, handleMore, user?.id]);

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Social Feed</Text>
            </View>

            {/* Loading state */}
            {isLoading && feed.length === 0 ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Loading feed...</Text>
                </View>
            ) : (
                /* Feed List - Optimized */
                <FlatList
                    data={feed}
                    keyExtractor={keyExtractor}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                    ItemSeparatorComponent={ItemSeparator}
                    ListEmptyComponent={EmptyFeed}
                    refreshControl={
                        <RefreshControl
                            refreshing={isLoading}
                            onRefresh={refresh}
                            tintColor={COLORS.primary}
                            colors={[COLORS.primary]}
                        />
                    }
                    // Performance optimizations
                    removeClippedSubviews={true}
                    initialNumToRender={5}
                    maxToRenderPerBatch={5}
                    windowSize={5}
                />
            )}

            {/* Post Options Bottom Sheet */}
            <PostOptionsBottomSheet
                visible={sheetVisible}
                userName={selectedPost?.userName || ''}
                onBlock={() => {
                    if (selectedPost) {
                        blockUser(selectedPost.userId);
                        Toast.show({ type: 'success', text1: 'Kullanıcı Engellendi', text2: 'Bu kişiye ait gönderiler akışından kaldırıldı.' });
                    }
                }}
                onHide={() => {
                    if (selectedPost) {
                        hidePost(selectedPost.id);
                        Toast.show({ type: 'success', text1: 'Gönderi Gizlendi', text2: 'Bu tür içerikleri daha az göreceksin.' });
                    }
                }}
                onReport={() => {
                    Toast.show({ type: 'success', text1: 'Şikayet Gönderildi', text2: 'Bildirimin için teşekkürler, ekibimiz inceleyecek.' });
                }}
                onClose={() => setSheetVisible(false)}
            />
        </SafeAreaView>
    );
}

// ============ STYLES ============
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 20,
        paddingVertical: 16,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: COLORS.textWhite,
    },
    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 120,
        flexGrow: 1,
    },

    // LOADING STATE
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 12,
    },
    loadingText: {
        fontSize: 14,
        color: COLORS.textGray,
    },

    // EMPTY STATE
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: COLORS.textWhite,
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: COLORS.textGray,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24,
        paddingHorizontal: 32,
    },
    emptyButtons: {
        flexDirection: 'row',
        gap: 12,
    },
    emptyButton: {
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.15)',
    },
    emptyButtonPrimary: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    emptyButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.textGray,
    },
    emptyButtonTextPrimary: {
        color: COLORS.textWhite,
    },
});
