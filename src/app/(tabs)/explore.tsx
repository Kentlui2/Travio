import { useState, useRef } from 'react'
import {
    View, Text, StyleSheet, TextInput, TouchableOpacity,
    Image, FlatList, Dimensions, ActivityIndicator
} from 'react-native'
import Mapbox, { Camera, MapView, PointAnnotation } from '@rnmapbox/maps'
import * as Location from 'expo-location'
import { getPublicPinsNearby } from '@/lib/pins'

const { width } = Dimensions.get('window')
const PHOTO_SIZE = width / 3

type PublicPin = {
    id: string
    latitude: number
    longitude: number
    place_name: string
    pin_photos: { photo_url: string; caption: string | null }[]
    profiles: { username: string } | null
}

export default function ExploreScreen() {
    const [query, setQuery] = useState('')
    const [pins, setPins] = useState<PublicPin[]>([])
    const [loading, setLoading] = useState(false)
    const [region, setRegion] = useState({ latitude: 14.6, longitude: 121, name: 'Philippines' })
    const cameraRef = useRef<Camera>(null)

    const loadNearbyPins = async (lat: number, lon: number) => {
        setLoading(true)
        try {
            const data = await getPublicPinsNearby(lat, lon, 20)
            setPins(data || [])
        } catch (err) {
            console.log('Error loading public pins:', err)
        }
        setLoading(false)
    }

    const handleSearch = async () => {
        if (!query.trim()) return
        setLoading(true)
        try {
            const results = await Location.geocodeAsync(query)
            if (results.length > 0) {
                const { latitude, longitude } = results[0]
                setRegion({ latitude, longitude, name: query })
                cameraRef.current?.setCamera({
                    centerCoordinate: [longitude, latitude],
                    zoomLevel: 12,
                    animationDuration: 800,
                })
                loadNearbyPins(latitude, longitude)
            }
        } catch (err) {
            console.log('Search error:', err)
        }
        setLoading(false)
    }

    return (
        <View style={styles.container}>
            {/* Search bar */}
            <View style={styles.searchBar}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search a place..."
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={query}
                    onChangeText={setQuery}
                    onSubmitEditing={handleSearch}
                    returnKeyType="search"
                />
                <TouchableOpacity onPress={handleSearch} style={styles.searchBtn}>
                    <Text style={styles.searchBtnText}>🔍</Text>
                </TouchableOpacity>
            </View>

            {/* Map */}
            <View style={styles.mapContainer}>
                <MapView style={styles.map} styleURL={Mapbox.StyleURL.Dark}>
                    <Camera
                        ref={cameraRef}
                        zoomLevel={5}
                        centerCoordinate={[region.longitude, region.latitude]}
                    />
                    {pins.map((pin) => (
                        <PointAnnotation key={pin.id} id={pin.id} coordinate={[pin.longitude, pin.latitude]}>
                            <View style={styles.exploreMarker}>
                                <Text style={styles.exploreMarkerText}>📍</Text>
                            </View>
                        </PointAnnotation>
                    ))}
                </MapView>
            </View>

            {/* Section title */}
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>📸 Pins in {region.name}</Text>
                {loading && <ActivityIndicator color="#E85D26" size="small" />}
            </View>

            {/* IG-style photo grid */}
            {pins.length === 0 && !loading ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No public pins here yet.</Text>
                    <Text style={styles.emptySubtext}>Be the first to share a memory from this spot!</Text>
                </View>
            ) : (
                <FlatList
                    data={pins}
                    keyExtractor={(item) => item.id}
                    numColumns={3}
                    contentContainerStyle={styles.grid}
                    renderItem={({ item }) => (
                        <TouchableOpacity style={styles.photoCell}>
                            {item.pin_photos?.[0] ? (
                                <Image source={{ uri: item.pin_photos[0].photo_url }} style={styles.photo} />
                            ) : (
                                <View style={[styles.photo, styles.photoPlaceholder]} />
                            )}
                        </TouchableOpacity>
                    )}
                />
            )}
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0D0D1A' },
    searchBar: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        marginTop: 60, marginHorizontal: 20, marginBottom: 12,
    },
    searchInput: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.08)',
        color: 'white', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14,
    },
    searchBtn: {
        backgroundColor: '#E85D26', borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 12,
    },
    searchBtnText: { fontSize: 14 },
    mapContainer: { height: 180, marginHorizontal: 20, borderRadius: 16, overflow: 'hidden' },
    map: { flex: 1 },
    exploreMarker: {
        width: 28, height: 28, borderRadius: 14,
        backgroundColor: '#E85D26', alignItems: 'center', justifyContent: 'center',
        borderWidth: 2, borderColor: 'white',
    },
    exploreMarkerText: { fontSize: 12 },
    sectionHeader: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        marginHorizontal: 20, marginTop: 20, marginBottom: 8,
    },
    sectionTitle: { color: 'white', fontSize: 14, fontWeight: '600' },
    grid: { paddingHorizontal: 16 },
    photoCell: { width: PHOTO_SIZE - 8, height: PHOTO_SIZE - 8, margin: 4 },
    photo: { width: '100%', height: '100%', borderRadius: 6 },
    photoPlaceholder: { backgroundColor: 'rgba(255,255,255,0.06)' },
    emptyState: { alignItems: 'center', marginTop: 40, paddingHorizontal: 40 },
    emptyText: { color: 'white', fontSize: 14, marginBottom: 6 },
    emptySubtext: { color: 'rgba(255,255,255,0.4)', fontSize: 12, textAlign: 'center' },
})