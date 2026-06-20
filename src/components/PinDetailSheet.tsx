import { forwardRef, useMemo } from 'react'
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'
import { sharePin } from '@/lib/pins'

type Pin = {
    id: string
    place_name: string
    is_wishlist: boolean
    rating: number | null
    visited_at: string
    pin_photos: { photo_url: string; caption: string | null }[]
}

type Props = {
    pin: Pin | null
    onClose: () => void
}

const PinDetailSheet = forwardRef<BottomSheet, Props>(({ pin, onClose }, ref) => {
    const snapPoints = useMemo(() => ['50%', '85%'], [])

    if (!pin) return null

    const photo = pin.pin_photos?.[0]
    const date = new Date(pin.visited_at).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    })

    const handleShare = async () => {
        if (!photo) return
        try {
            await sharePin(photo.photo_url, pin.place_name, photo.caption || undefined)
        } catch (err) {
            console.log('Could not share:', err)
        }
    }

    return (
        <BottomSheet
            ref={ref}
            index={-1}
            snapPoints={snapPoints}
            enablePanDownToClose
            onClose={onClose}
            backgroundStyle={styles.sheetBg}
            handleIndicatorStyle={styles.handle}
        >
            <BottomSheetView style={styles.content}>
                {photo && (
                    <Image source={{ uri: photo.photo_url }} style={styles.photo} />
                )}

                <View style={styles.badgeRow}>
                    <View style={[styles.badge, pin.is_wishlist ? styles.badgeWishlist : styles.badgeVisited]}>
                        <Text style={styles.badgeText}>
                            {pin.is_wishlist ? '🗺️ Wishlist' : '✓ Visited'}
                        </Text>
                    </View>
                </View>

                <Text style={styles.placeName}>{pin.place_name}</Text>
                <Text style={styles.date}>📅 {date}</Text>

                {pin.rating ? (
                    <Text style={styles.rating}>
                        {'⭐'.repeat(pin.rating)}{'☆'.repeat(5 - pin.rating)}
                    </Text>
                ) : null}

                {photo?.caption ? (
                    <Text style={styles.caption}>{photo.caption}</Text>
                ) : null}

                <View style={styles.actions}>
                    <TouchableOpacity style={styles.actionBtn}>
                        <Text style={styles.actionText}>✏️ Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
                        <Text style={styles.actionText}>📤 Share</Text>
                    </TouchableOpacity>
                </View>
            </BottomSheetView>
        </BottomSheet>
    )
})

export default PinDetailSheet

const styles = StyleSheet.create({
    sheetBg: { backgroundColor: '#1A1A2E' },
    handle: { backgroundColor: 'rgba(255,255,255,0.3)' },
    content: { padding: 20, flex: 1 },
    photo: { width: '100%', height: 200, borderRadius: 14, marginBottom: 16 },
    badgeRow: { flexDirection: 'row', marginBottom: 10 },
    badge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
    badgeVisited: { backgroundColor: '#E85D26' },
    badgeWishlist: { backgroundColor: '#2A9D8F' },
    badgeText: { color: 'white', fontSize: 11, fontWeight: '600' },
    placeName: { color: 'white', fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
    date: { color: '#F4A574', fontSize: 12, marginBottom: 8 },
    rating: { fontSize: 16, marginBottom: 12 },
    caption: { color: 'rgba(255,255,255,0.7)', fontSize: 14, fontStyle: 'italic', lineHeight: 20, marginBottom: 20 },
    actions: { flexDirection: 'row', gap: 10 },
    actionBtn: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 10, paddingVertical: 12, alignItems: 'center',
    },
    actionText: { color: 'white', fontSize: 13 },
})