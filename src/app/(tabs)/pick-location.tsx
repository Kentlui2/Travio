import { useState, useRef } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import Mapbox, { Camera, MapView } from '@rnmapbox/maps'
import { useRouter } from 'expo-router'
import * as Location from 'expo-location'
import { colors, fonts } from '@/constants/theme'

export default function PickLocation() {
    const router = useRouter()
    const cameraRef = useRef<Camera>(null)
    const [center, setCenter] = useState<{ latitude: number; longitude: number } | null>(null)
    const [placeName, setPlaceName] = useState('Move the map to pick a spot')
    const [loading, setLoading] = useState(false)

    const handleRegionChange = async (e: any) => {
        const [longitude, latitude] = e.geometry.coordinates
        setCenter({ latitude, longitude })
    }

    const handleRegionDidChange = async (e: any) => {
        const [longitude, latitude] = e.geometry.coordinates
        setLoading(true)
        try {
            const geocode = await Location.reverseGeocodeAsync({ latitude, longitude })
            const place = geocode[0]
            const name = place
                ? [place.name, place.city, place.region].filter(Boolean).join(', ')
                : 'Unknown location'
            setPlaceName(name)
        } catch {
            setPlaceName('Unknown location')
        }
        setLoading(false)
    }
    const handleConfirm = () => {
        if (!center) return
        router.replace({
            pathname: '/(tabs)/create-pin',
            params: {
                latitude: center.latitude.toString(),
                longitude: center.longitude.toString(),
                placeName,
            },
        })
    }

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                styleURL={Mapbox.StyleURL.Dark}
                onRegionIsChanging={handleRegionChange}
                onRegionDidChange={handleRegionDidChange}
            >
                <Camera ref={cameraRef} zoomLevel={14} />
            </MapView>

            {/* Fixed center crosshair */}
            <View style={styles.crosshairWrapper} pointerEvents="none">
                <View style={styles.crosshairPin}>
                    <Text style={styles.crosshairEmoji}>📍</Text>
                </View>
                <View style={styles.crosshairDot} />
            </View>

            {/* Top bar */}
            <View style={styles.topBar}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backText}>✕</Text>
                </TouchableOpacity>
                <Text style={styles.topBarTitle}>Choose a location</Text>
            </View>

            {/* Bottom confirm card */}
            <View style={styles.bottomCard}>
                <Text style={styles.placeLabel}>
                    {loading ? 'Finding place name...' : placeName}
                </Text>
                <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
                    <Text style={styles.confirmText}>Use this location</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    map: { flex: 1 },
    crosshairWrapper: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        marginLeft: -22,
        marginTop: -50,
        alignItems: 'center',
    },
    crosshairPin: {
        width: 44, height: 44, borderRadius: 10,
        backgroundColor: colors.visited,
        alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: colors.white,
        shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, elevation: 8,
    },
    crosshairEmoji: { fontSize: 20 },
    crosshairDot: {
        width: 6, height: 6, borderRadius: 3,
        backgroundColor: colors.white, marginTop: 4,
    },
    topBar: {
        position: 'absolute', top: 56, left: 16, right: 16,
        flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    backBtn: {
        width: 36, height: 36, borderRadius: 18,
        backgroundColor: colors.background, borderWidth: 1, borderColor: colors.surfaceBorder,
        alignItems: 'center', justifyContent: 'center',
    },
    backText: { color: colors.textPrimary, fontSize: 16 },
    topBarTitle: {
        color: colors.textPrimary, fontFamily: fonts.bodySemiBold, fontSize: 15,
        backgroundColor: colors.background, paddingHorizontal: 14, paddingVertical: 10,
        borderRadius: 12, borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    bottomCard: {
        position: 'absolute', bottom: 28, left: 16, right: 16,
        backgroundColor: colors.background, borderRadius: 16,
        padding: 16, borderWidth: 1, borderColor: colors.surfaceBorder,
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, elevation: 8,
    },
    placeLabel: {
        color: colors.textPrimary, fontFamily: fonts.body, fontSize: 14, marginBottom: 12,
    },
    confirmBtn: {
        backgroundColor: colors.visited, borderRadius: 12,
        paddingVertical: 14, alignItems: 'center',
    },
    confirmText: { color: colors.white, fontFamily: fonts.bodySemiBold, fontSize: 14 },
})