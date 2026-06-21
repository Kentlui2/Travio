import { useState, useEffect, useMemo, useRef } from 'react'
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    Image, ScrollView, ActivityIndicator, FlatList,
    Modal, Dimensions, Animated, PanResponder
} from 'react-native'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { BlurView } from 'expo-blur'
import { Search, X, Share2, Bookmark, MapPin, Info, Flag } from 'lucide-react-native'
import { sharePin } from '@/lib/pins'

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')
const GRID_GAP = 4
const TILE_SIZE = (SCREEN_WIDTH - 32 - GRID_GAP * 2) / 3

type ExplorePin = {
    id: string
    place_name: string
    latitude: number
    longitude: number
    pin_photos: { photo_url: string; caption: string | null }[]
}

const FILTERS = ['For You', 'Nearby', 'Trending']

export default function ExploreScreen() {
    const { theme, isDark } = useTheme()
    const [query, setQuery] = useState('')
    const [pins, setPins] = useState<ExplorePin[]>([])
    const [loading, setLoading] = useState(true)
    const [activeFilter, setActiveFilter] = useState('For You')
    const [placeFilters, setPlaceFilters] = useState<string[]>([])

    const [viewerPin, setViewerPin] = useState<ExplorePin | null>(null)
    const [actionPin, setActionPin] = useState<ExplorePin | null>(null)

    useEffect(() => {
        loadExplorePins()
    }, [])

    const loadExplorePins = async () => {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('pins')
                .select('id, place_name, latitude, longitude, pin_photos(*)')
                .eq('is_public', true)
                .order('created_at', { ascending: false })
                .limit(60)

            if (error) throw error
            setPins(data || [])

            const uniquePlaces = Array.from(
                new Set((data || []).map((p) => p.place_name.split(',')[0].trim()))
            ).slice(0, 8)
            setPlaceFilters(uniquePlaces)
        } catch (err) {
            console.log('Error loading explore pins:', err)
        }
        setLoading(false)
    }

    const filteredPins = useMemo(() => {
        if (FILTERS.includes(activeFilter)) return pins
        return pins.filter((p) => p.place_name.includes(activeFilter))
    }, [pins, activeFilter])

    const handleShare = async (pin: ExplorePin) => {
        const photo = pin.pin_photos?.[0]
        if (!photo) return
        try {
            await sharePin(photo.photo_url, pin.place_name, photo.caption || undefined)
        } catch (err) {
            console.log('Share error:', err)
        }
        setActionPin(null)
    }

    return (
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            {/* Search pill */}
            <View style={styles.searchPillWrapper}>
                <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={styles.searchBlurFill} />
                <View style={[styles.searchPillContent, { borderColor: theme.glassBorder }]}>
                    <Search size={16} color={theme.textSecondary} />
                    <TextInput
                        style={[styles.searchInput, { color: theme.textPrimary }]}
                        placeholder="Search a place..."
                        placeholderTextColor={theme.textSecondary}
                        value={query}
                        onChangeText={setQuery}
                        returnKeyType="search"
                    />
                </View>
            </View>

            {/* Filter chips */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsRow}
                style={styles.chipsScroll}
            >
                {[...FILTERS, ...placeFilters].map((filter) => {
                    const isActive = activeFilter === filter
                    return (
                        <TouchableOpacity
                            key={filter}
                            onPress={() => setActiveFilter(filter)}
                            style={[
                                styles.chip,
                                {
                                    backgroundColor: isActive ? theme.primary : theme.surface,
                                    borderColor: isActive ? theme.primary : theme.surfaceBorder,
                                },
                            ]}
                        >
                            <Text style={[styles.chipText, { color: isActive ? '#FFFFFF' : theme.textPrimary }]}>
                                {filter}
                            </Text>
                        </TouchableOpacity>
                    )
                })}
            </ScrollView>

            {/* 3x3 Grid */}
            {loading ? (
                <ActivityIndicator color={theme.primary} style={{ marginTop: 40 }} />
            ) : filteredPins.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={[styles.emptyText, { color: theme.textPrimary }]}>No public pins yet.</Text>
                    <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>Be the first to share a memory!</Text>
                </View>
            ) : (
                <FlatList
                    data={filteredPins}
                    keyExtractor={(item) => item.id}
                    numColumns={3}
                    contentContainerStyle={styles.grid}
                    columnWrapperStyle={{ gap: GRID_GAP }}
                    renderItem={({ item }) => {
                        const photo = item.pin_photos?.[0]
                        return (
                            <TouchableOpacity
                                style={styles.tile}
                                onPress={() => setViewerPin(item)}
                                onLongPress={() => setActionPin(item)}
                                activeOpacity={0.85}
                            >
                                {photo ? (
                                    <Image source={{ uri: photo.photo_url }} style={styles.tileImage} />
                                ) : (
                                    <View style={[styles.tileImage, { backgroundColor: theme.surface }]} />
                                )}
                            </TouchableOpacity>
                        )
                    }}
                />
            )}

            {/* Full-screen photo viewer */}
            <PhotoViewer pin={viewerPin} onClose={() => setViewerPin(null)} />

            {/* Long-press action modal */}
            <Modal
                visible={!!actionPin}
                transparent
                animationType="fade"
                onRequestClose={() => setActionPin(null)}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setActionPin(null)}
                >
                    <View style={[styles.actionSheet, { backgroundColor: theme.background, borderColor: theme.surfaceBorder }]}>
                        <Text style={[styles.actionSheetTitle, { color: theme.textPrimary, fontFamily: fonts.display }]} numberOfLines={1}>
                            {actionPin?.place_name}
                        </Text>

                        <TouchableOpacity style={styles.actionRow} onPress={() => actionPin && handleShare(actionPin)}>
                            <Share2 size={18} color={theme.textPrimary} />
                            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>Share</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionRow} onPress={() => setActionPin(null)}>
                            <Bookmark size={18} color={theme.textPrimary} />
                            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>Save</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionRow} onPress={() => setActionPin(null)}>
                            <MapPin size={18} color={theme.textPrimary} />
                            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>View on map</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.actionRow}
                            onPress={() => { setViewerPin(actionPin); setActionPin(null) }}
                        >
                            <Info size={18} color={theme.textPrimary} />
                            <Text style={[styles.actionRowText, { color: theme.textPrimary }]}>View full details</Text>
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.actionRow} onPress={() => setActionPin(null)}>
                            <Flag size={18} color={theme.accent} />
                            <Text style={[styles.actionRowText, { color: theme.accent }]}>Report</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </View>
    )
}

// ---- Full-screen photo viewer with swipe-down-to-close ----
function PhotoViewer({ pin, onClose }: { pin: ExplorePin | null; onClose: () => void }) {
    const translateY = useRef(new Animated.Value(0)).current
    const { theme } = useTheme()

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 10,
            onPanResponderMove: (_, gesture) => {
                if (gesture.dy > 0) translateY.setValue(gesture.dy)
            },
            onPanResponderRelease: (_, gesture) => {
                if (gesture.dy > 120) {
                    Animated.timing(translateY, { toValue: SCREEN_HEIGHT, duration: 200, useNativeDriver: true })
                        .start(() => {
                            translateY.setValue(0)
                            onClose()
                        })
                } else {
                    Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start()
                }
            },
        })
    ).current

    if (!pin) return null
    const photo = pin.pin_photos?.[0]

    return (
        <Modal visible={!!pin} transparent animationType="fade" onRequestClose={onClose}>
            <Animated.View
                style={[styles.viewerContainer, { transform: [{ translateY }] }]}
                {...panResponder.panHandlers}
            >
                <TouchableOpacity style={styles.viewerCloseBtn} onPress={onClose}>
                    <X size={22} color="#FFFFFF" />
                </TouchableOpacity>

                {photo && (
                    <Image source={{ uri: photo.photo_url }} style={styles.viewerImage} resizeMode="contain" />
                )}

                <View style={styles.viewerCaption}>
                    <Text style={styles.viewerPlaceName}>{pin.place_name}</Text>
                    {photo?.caption && <Text style={styles.viewerCaptionText}>{photo.caption}</Text>}
                </View>
            </Animated.View>
        </Modal>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    searchPillWrapper: {
        marginTop: 56, marginHorizontal: 16, height: 50, borderRadius: 25, overflow: 'hidden',
    },
    searchBlurFill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
    searchPillContent: {
        flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8,
        paddingHorizontal: 18, borderWidth: 1, borderRadius: 25,
    },
    searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 14 },

    chipsScroll: { marginTop: 14, flexGrow: 0 },
    chipsRow: { paddingHorizontal: 16, gap: 8 },
    chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
    chipText: { fontFamily: fonts.bodyMedium, fontSize: 13 },

    grid: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 100, gap: GRID_GAP },
    tile: { width: TILE_SIZE, height: TILE_SIZE, borderRadius: 8, overflow: 'hidden' },
    tileImage: { width: '100%', height: '100%' },

    emptyState: { alignItems: 'center', marginTop: 60, paddingHorizontal: 40 },
    emptyText: { fontFamily: fonts.body, fontSize: 14, marginBottom: 6 },
    emptySubtext: { fontFamily: fonts.body, fontSize: 12, textAlign: 'center' },

    // Action modal
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    actionSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 36, borderWidth: 1 },
    actionSheetTitle: { fontSize: 17, marginBottom: 14 },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 },
    actionRowText: { fontFamily: fonts.bodyMedium, fontSize: 15 },

    // Photo viewer
    viewerContainer: { flex: 1, backgroundColor: '#000000', justifyContent: 'center' },
    viewerCloseBtn: {
        position: 'absolute', top: 50, right: 20, zIndex: 10,
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center',
    },
    viewerImage: { width: SCREEN_WIDTH, height: SCREEN_HEIGHT * 0.7 },
    viewerCaption: { position: 'absolute', bottom: 50, left: 20, right: 20 },
    viewerPlaceName: { color: '#FFFFFF', fontFamily: fonts.display, fontSize: 20, marginBottom: 4 },
    viewerCaptionText: { color: 'rgba(255,255,255,0.7)', fontFamily: fonts.body, fontSize: 14 },
})