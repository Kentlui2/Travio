import { useEffect, useState, useCallback, useRef } from 'react'
import { StyleSheet, View, Text, TouchableOpacity, TextInput, Image } from 'react-native'
import Mapbox, { Camera, LocationPuck, MapView, PointAnnotation } from '@rnmapbox/maps'
import * as Location from 'expo-location'
import { useRouter, useFocusEffect } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { getUserPins } from '@/lib/pins'
import BottomSheet from '@gorhom/bottom-sheet'
import PinDetailSheet from '@/components/PinDetailSheet'
import { colors, fonts } from '@/constants/theme'

type Pin = {
    id: string
    latitude: number
    longitude: number
    place_name: string
    is_wishlist: boolean
    rating: number | null
    visited_at: string
    pin_photos: { photo_url: string; caption: string | null }[]
}

export default function MapScreen() {
    const router = useRouter()
    const [hasPermission, setHasPermission] = useState(false)
    const [pins, setPins] = useState<Pin[]>([])
    const [selectedPin, setSelectedPin] = useState<Pin | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const sheetRef = useRef<BottomSheet>(null)
    const cameraRef = useRef<Camera>(null)

    useEffect(() => {
        (async () => {
            const { status } = await Location.requestForegroundPermissionsAsync()
            setHasPermission(status === 'granted')
        })()
    }, [])

    const loadPins = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        try {
            const data = await getUserPins(user.id)
            setPins(data || [])
        } catch (err) {
            console.log('Error loading pins:', err)
        }
    }, [])

    useFocusEffect(
        useCallback(() => {
            loadPins()
        }, [loadPins])
    )

    const handlePinPress = (pin: Pin) => {
        setSelectedPin(pin)
        sheetRef.current?.snapToIndex(0)
    }

    const handleSearch = async () => {
        if (!searchQuery.trim()) return
        try {
            const results = await Location.geocodeAsync(searchQuery)
            if (results.length > 0) {
                const { latitude, longitude } = results[0]
                cameraRef.current?.setCamera({
                    centerCoordinate: [longitude, latitude],
                    zoomLevel: 14,
                    animationDuration: 800,
                })
            }
        } catch (err) {
            console.log('Search error:', err)
        }
    }

    const recenterToUser = async () => {
        const loc = await Location.getCurrentPositionAsync({})
        cameraRef.current?.setCamera({
            centerCoordinate: [loc.coords.longitude, loc.coords.latitude],
            zoomLevel: 14,
            animationDuration: 600,
        })
    }

    if (!hasPermission) {
        return (
            <View style={styles.container}>
                <Text style={styles.permissionText}>
                    Travio needs your location to show where you've been.
                </Text>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            <MapView style={styles.map} styleURL={Mapbox.StyleURL.Dark}>
                <Camera ref={cameraRef} zoomLevel={14} followUserLocation followZoomLevel={14} />
                <LocationPuck
                    puckBearingEnabled
                    puckBearing="heading"
                    pulsing={{ isEnabled: true, color: colors.visited }}
                />

                {pins.map((pin) => {
                    const photo = pin.pin_photos?.[0]
                    return (
                        <PointAnnotation
                            key={pin.id}
                            id={pin.id}
                            coordinate={[pin.longitude, pin.latitude]}
                            onSelected={() => handlePinPress(pin)}
                        >
                            <View style={styles.photoMarker}>
                                {photo ? (
                                    <Image source={{ uri: photo.photo_url }} style={styles.photoMarkerImage} />
                                ) : (
                                    <View style={styles.photoMarkerPlaceholder} />
                                )}
                            </View>
                        </PointAnnotation>
                    )
                })}
            </MapView>

            {/* Search bar */}
            <View style={styles.searchBar}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search a place..."
                    placeholderTextColor={colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onSubmitEditing={handleSearch}
                    returnKeyType="search"
                />
            </View>

            {/* Recenter control */}
            <TouchableOpacity style={styles.controlBtn} onPress={recenterToUser}>
                <Text style={styles.controlIcon}>🎯</Text>
            </TouchableOpacity>

            {/* Legend */}
            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.visited }]} />
                    <Text style={styles.legendText}>Visited</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: colors.wishlist }]} />
                    <Text style={styles.legendText}>Wishlist</Text>
                </View>
            </View>

            {/* FAB */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push('/(tabs)/create-pin')}
                activeOpacity={0.85}
            >
                <Text style={styles.fabIcon}>📍</Text>
                <Text style={styles.fabText}>Mark My Visit</Text>
            </TouchableOpacity>

            <PinDetailSheet
                ref={sheetRef}
                pin={selectedPin}
                onClose={() => setSelectedPin(null)}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    map: { flex: 1 },
    permissionText: {
        color: colors.textPrimary,
        fontFamily: fonts.body,
        fontSize: 15,
        textAlign: 'center',
        padding: 24,
        lineHeight: 22,
    },

    searchBar: {
        position: 'absolute',
        top: 56,
        left: 16,
        right: 16,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
        elevation: 6,
    },
    searchIcon: { fontSize: 14, marginRight: 8 },
    searchInput: {
        flex: 1,
        color: colors.textPrimary,
        fontFamily: fonts.body,
        fontSize: 14,
        paddingVertical: 10,
    },

    controlBtn: {
        position: 'absolute',
        right: 16,
        bottom: 110,
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: colors.background,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 6,
    },
    controlIcon: { fontSize: 18 },

    legend: {
        position: 'absolute',
        left: 16,
        bottom: 110,
        backgroundColor: colors.background,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        borderColor: colors.surfaceBorder,
    },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
    legendDot: { width: 8, height: 8, borderRadius: 4 },
    legendText: { color: colors.textSecondary, fontFamily: fonts.body, fontSize: 10 },

    fab: {
        position: 'absolute',
        bottom: 28,
        alignSelf: 'center',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: colors.visited,
        borderRadius: 30,
        paddingVertical: 16,
        paddingHorizontal: 26,
        shadowColor: colors.visited,
        shadowOpacity: 0.45,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 10,
    },
    fabIcon: { fontSize: 16 },
    fabText: { color: colors.white, fontFamily: fonts.bodySemiBold, fontSize: 14 },

    photoMarker: {
        width: 44,
        height: 44,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: colors.white,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.45,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 8,
        backgroundColor: colors.background,
    },
    photoMarkerImage: {
        width: '100%',
        height: '100%',
    },
    photoMarkerPlaceholder: {
        width: '100%',
        height: '100%',
        backgroundColor: colors.surface,
    },
})