import { forwardRef, useMemo } from 'react'
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'
import { sharePin } from '@/lib/pins'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { Pencil, Share2, Star } from 'lucide-react-native'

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
    const { theme, isDark } = useTheme()
    const snapPoints = useMemo(() => ['55%', '88%'], [])

    const photo = pin?.pin_photos?.[0]
    const date = pin ? new Date(pin.visited_at).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    }) : ''

    const handleShare = async () => {
        if (!photo || !pin) return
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
            backgroundStyle={{ backgroundColor: theme.background }}
            handleIndicatorStyle={{ backgroundColor: theme.surfaceBorder, width: 36 }}
        >
            {pin && (
                <BottomSheetView style={styles.content}>
                    {photo && (
                        <Image source={{ uri: photo.photo_url }} style={styles.photo} />
                    )}

                    <Text style={[styles.placeName, { color: theme.textPrimary }]}>{pin.place_name}</Text>
                    <Text style={[styles.date, { color: theme.textSecondary }]}>{date}</Text>

                    {pin.rating ? (
                        <View style={styles.ratingRow}>
                            {[1, 2, 3, 4, 5].map((i) => (
                                <Star
                                    key={i}
                                    size={16}
                                    color={theme.primary}
                                    fill={i <= pin.rating! ? theme.primary : 'transparent'}
                                />
                            ))}
                        </View>
                    ) : null}

                    {photo?.caption ? (
                        <Text style={[styles.caption, { color: theme.textPrimary }]}>{photo.caption}</Text>
                    ) : null}

                    <View style={[styles.divider, { backgroundColor: theme.surfaceBorder }]} />

                    <View style={styles.actions}>
                        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}>
                            <Pencil size={15} color={theme.textPrimary} />
                            <Text style={[styles.actionText, { color: theme.textPrimary }]}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                            onPress={handleShare}
                        >
                            <Share2 size={15} color={theme.textPrimary} />
                            <Text style={[styles.actionText, { color: theme.textPrimary }]}>Share</Text>
                        </TouchableOpacity>
                    </View>
                </BottomSheetView>
            )}
        </BottomSheet>
    )
})

export default PinDetailSheet

const styles = StyleSheet.create({
    content: { padding: 22, flex: 1 },
    photo: { width: '100%', height: 220, borderRadius: 16, marginBottom: 18 },
    placeName: { fontFamily: fonts.display, fontSize: 24, marginBottom: 4 },
    date: { fontFamily: fonts.body, fontSize: 12, marginBottom: 10 },
    ratingRow: { flexDirection: 'row', gap: 3, marginBottom: 14 },
    caption: {
        fontFamily: fonts.displayMedium, fontSize: 15, fontStyle: 'italic',
        lineHeight: 22, marginBottom: 20, opacity: 0.85,
    },
    divider: { height: 1, marginBottom: 16 },
    actions: { flexDirection: 'row', gap: 10 },
    actionBtn: {
        flex: 1, flexDirection: 'row', gap: 6,
        borderRadius: 12, paddingVertical: 13,
        alignItems: 'center', justifyContent: 'center', borderWidth: 1,
    },
    actionText: { fontFamily: fonts.bodyMedium, fontSize: 13 },
})