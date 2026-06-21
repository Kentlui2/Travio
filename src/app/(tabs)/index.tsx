import { useEffect, useState, useCallback, useRef } from 'react'
import { StyleSheet, View, Text, TouchableOpacity, TextInput, Image } from 'react-native'
import Mapbox, { Camera, LocationPuck, MapView, PointAnnotation } from '@rnmapbox/maps'
import * as Location from 'expo-location'
import { useRouter, useFocusEffect } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { getUserPins } from '@/lib/pins'
import BottomSheet from '@gorhom/bottom-sheet'
import PinDetailSheet from '@/components/PinDetailSheet'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { BlurView } from 'expo-blur'
import { Search, Crosshair, Plus } from 'lucide-react-native'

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
    const { theme, isDark } = useTheme()
    const [hasPermission, setHasPermission] = useState(false)
    const [pins, setPins] = useState<Pin[]>([])
    const [selectedPin, setSelectedPin] = useState<Pin | null>(null)
    const [searchQuery, setSearchQuery] = useState('')
    const sheetRef = useRef<BottomSheet>(null)
    const cameraRef = useRef<Camera>(null)
    const [followUser, setFollowUser] = useState(true)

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
                setFollowUser(false)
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
        setFollowUser(true)
        const loc = await Location.getCurrentPositionAsync({})
        cameraRef.current?.setCamera({
            centerCoordinate: [loc.coords.longitude, loc.coords.latitude],
            zoomLevel: 14,
            animationDuration: 600,
        })
    }

    if (!hasPermission) {
        return (
            <View style={[styles.container, { backgroundColor: theme.background }]}>
                <Text style={{ color: theme.textPrimary, fontFamily: fonts.body, fontSize: 15, textAlign: 'center', padding: 24 }}>
                    Travio needs your location to show where you've been.
                </Text>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            <MapView style={styles.map} styleURL={isDark ? Mapbox.StyleURL.Dark : Mapbox.StyleURL.Light}>
                <Camera ref={cameraRef} zoomLevel={14} followUserLocation={followUser} followZoomLevel={14} />
                <LocationPuck
                    puckBearingEnabled
                    puckBearing="heading"
                    pulsing={{ isEnabled: true, color: theme.primary }}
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
                            <View style={[styles.photoMarker, { borderColor: theme.background }]}>
                                {photo ? (
                                    <Image source={{ uri: photo.photo_url }} style={styles.photoMarkerImage} />
                                ) : (
                                    <View style={[styles.photoMarkerImage, { backgroundColor: theme.surface }]} />
                                )}
                            </View>
                        </PointAnnotation>
                    )
                })}
            </MapView>

            {/* Glass search pill */}
            <View style={styles.searchPillWrapper}>
                <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={styles.searchBlurFill} />
                <View style={[styles.searchPillContent, { borderColor: theme.glassBorder }]}>
                    <Search size={16} color={theme.textSecondary} />
                    <TextInput
                        style={[styles.searchInput, { color: theme.textPrimary }]}
                        placeholder="Search a place..."
                        placeholderTextColor={theme.textSecondary}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                    />
                </View>
            </View>

            {/* Recenter glass pill */}
            <BlurView intensity={60} tint={isDark ? 'dark' : 'light'} style={[styles.controlBtn, { borderColor: theme.glassBorder }]}>
                <TouchableOpacity onPress={recenterToUser} style={styles.controlBtnInner}>
                    <Crosshair size={18} color={theme.textPrimary} />
                </TouchableOpacity>
            </BlurView>

            <PinDetailSheet
                ref={sheetRef}
                pin={selectedPin}
                onClose={() => setSelectedPin(null)}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    map: { flex: 1 },

    searchPillWrapper: {
        position: 'absolute',
        top: 56,
        left: 16,
        right: 16,
        height: 50,
        borderRadius: 25,
        overflow: 'hidden',
    },
    searchBlurFill: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
    },
    searchPillContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 18,
        borderWidth: 1,
        borderRadius: 25,
    },
    searchInput: {
        flex: 1,
        fontFamily: fonts.body,
        fontSize: 14,
    },

    controlBtn: {
        position: 'absolute',
        right: 16,
        bottom: 130,
        width: 46,
        height: 46,
        borderRadius: 23,
        borderWidth: 1,
        overflow: 'hidden',
    },
    controlBtnInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    photoMarker: {
        width: 44,
        height: 44,
        borderRadius: 12,
        borderWidth: 2,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.45,
        shadowRadius: 5,
        shadowOffset: { width: 0, height: 2 },
        elevation: 8,
    },
    photoMarkerImage: { width: '100%', height: '100%' },
})