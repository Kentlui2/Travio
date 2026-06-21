import { useState, useRef } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import Mapbox, { Camera, MapView } from '@rnmapbox/maps'
import { useRouter } from 'expo-router'
import * as Location from 'expo-location'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { X, MapPin } from 'lucide-react-native'

export default function PickLocation() {
    const router = useRouter()
    const { theme, isDark } = useTheme()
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
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <MapView
                style={styles.map}
                styleURL={isDark ? Mapbox.StyleURL.Dark : Mapbox.StyleURL.Light}
                onRegionIsChanging={handleRegionChange}
                onRegionDidChange={handleRegionDidChange}
            >
                <Camera ref={cameraRef} zoomLevel={14} />
            </MapView>

            <View style={styles.crosshairWrapper} pointerEvents="none">
                <View style={[styles.crosshairPin, { backgroundColor: theme.primary }]}>
                    <MapPin size={20} color="#FFFFFF" />
                </View>
                <View style={[styles.crosshairDot, { backgroundColor: theme.textPrimary }]} />
            </View>

            <View style={styles.topBar}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={[styles.backBtn, { backgroundColor: theme.background, borderColor: theme.surfaceBorder }]}
                >
                    <X size={18} color={theme.textPrimary} />
                </TouchableOpacity>
                <Text style={[styles.topBarTitle, {
                    color: theme.textPrimary,
                    backgroundColor: theme.background,
                    borderColor: theme.surfaceBorder,
                }]}>
                    Choose a location
                </Text>
            </View>

            <View style={[styles.bottomCard, { backgroundColor: theme.background, borderColor: theme.surfaceBorder }]}>
                <Text style={[styles.placeLabel, { color: theme.textPrimary }]}>
                    {loading ? 'Finding place name...' : placeName}
                </Text>
                <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: theme.primary }]} onPress={handleConfirm}>
                    <Text style={styles.confirmText}>Use this location</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    map: { flex: 1 },
    crosshairWrapper: {
        position: 'absolute', top: '50%', left: '50%',
        marginLeft: -22, marginTop: -50, alignItems: 'center',
    },
    crosshairPin: {
        width: 44, height: 44, borderRadius: 12,
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 4, elevation: 8,
    },
    crosshairDot: { width: 6, height: 6, borderRadius: 3, marginTop: 4 },
    topBar: {
        position: 'absolute', top: 56, left: 16, right: 16,
        flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    backBtn: {
        width: 36, height: 36, borderRadius: 18, borderWidth: 1,
        alignItems: 'center', justifyContent: 'center',
    },
    topBarTitle: {
        fontFamily: fonts.bodySemiBold, fontSize: 15,
        paddingHorizontal: 14, paddingVertical: 10,
        borderRadius: 12, borderWidth: 1,
    },
    bottomCard: {
        position: 'absolute', bottom: 28, left: 16, right: 16,
        borderRadius: 16, padding: 16, borderWidth: 1,
        shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, elevation: 8,
    },
    placeLabel: { fontFamily: fonts.body, fontSize: 14, marginBottom: 12 },
    confirmBtn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    confirmText: { color: '#FFFFFF', fontFamily: fonts.bodySemiBold, fontSize: 14 },
})