import { useState, useCallback } from 'react'
import { View, Text, StyleSheet, Image, FlatList, TouchableOpacity, Dimensions } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Mapbox, { Camera, MapView, PointAnnotation } from '@rnmapbox/maps'
import { supabase } from '@/lib/supabase'
import { getUserPins, getProfileStats } from '@/lib/pins'

const { width } = Dimensions.get('window')

type Pin = {
    id: string
    latitude: number
    longitude: number
    is_wishlist: boolean
    pin_photos: { photo_url: string }[]
}

export default function ProfileScreen() {
    const router = useRouter()
    const [pins, setPins] = useState<Pin[]>([])
    const [stats, setStats] = useState({ visited: 0, wishlist: 0, total: 0 })
    const [username, setUsername] = useState('')

    const loadProfile = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        setUsername(user.user_metadata?.username || user.email?.split('@')[0] || 'Traveler')

        const [pinsData, statsData] = await Promise.all([
            getUserPins(user.id),
            getProfileStats(user.id),
        ])

        setPins(pinsData || [])
        setStats(statsData)
    }, [])

    useFocusEffect(
        useCallback(() => {
            loadProfile()
        }, [loadProfile])
    )

    const handleLogout = async () => {
        await supabase.auth.signOut()
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Hey there,</Text>
                    <Text style={styles.username}>{username}</Text>
                </View>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                    <Text style={styles.logoutText}>Log out</Text>
                </TouchableOpacity>
            </View>

            {/* Map-first profile */}
            <View style={styles.mapContainer}>
                <MapView
                    style={styles.map}
                    styleURL={Mapbox.StyleURL.Dark}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    pitchEnabled={false}
                >
                    <Camera zoomLevel={2} centerCoordinate={[121, 13]} />
                    {pins.map((pin) => (
                        <PointAnnotation key={pin.id} id={pin.id} coordinate={[pin.longitude, pin.latitude]}>
                            <View style={[
                                styles.miniPin,
                                pin.is_wishlist ? styles.pinWishlist : styles.pinVisited
                            ]} />
                        </PointAnnotation>
                    ))}
                </MapView>
            </View>

            {/* Stats row */}
            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <Text style={styles.statNum}>{stats.visited}</Text>
                    <Text style={styles.statLabel}>Visited</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statNum}>{stats.wishlist}</Text>
                    <Text style={styles.statLabel}>Wishlist</Text>
                </View>
                <View style={styles.statBox}>
                    <Text style={styles.statNum}>{stats.total}</Text>
                    <Text style={styles.statLabel}>Total Pins</Text>
                </View>
            </View>

            {/* Recent pins grid */}
            <Text style={styles.sectionTitle}>Recent Pins</Text>
            <FlatList
                data={pins}
                keyExtractor={(item) => item.id}
                numColumns={3}
                contentContainerStyle={styles.grid}
                renderItem={({ item }) => (
                    <View style={styles.gridItem}>
                        {item.pin_photos?.[0] ? (
                            <Image source={{ uri: item.pin_photos[0].photo_url }} style={styles.gridImage} />
                        ) : (
                            <View style={[styles.gridImage, styles.gridPlaceholder]} />
                        )}
                    </View>
                )}
            />
        </View>
    )
}

const PIN_SIZE = (width - 48) / 3

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0D0D1A' },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16,
    },
    greeting: { color: 'rgba(255,255,255,0.5)', fontSize: 13 },
    username: { color: 'white', fontSize: 20, fontWeight: 'bold' },
    logoutBtn: { paddingHorizontal: 12, paddingVertical: 6 },
    logoutText: { color: '#F4A574', fontSize: 12 },
    mapContainer: { height: 180, marginHorizontal: 20, borderRadius: 16, overflow: 'hidden' },
    map: { flex: 1 },
    miniPin: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: 'white' },
    pinVisited: { backgroundColor: '#E85D26' },
    pinWishlist: { backgroundColor: '#2A9D8F' },
    statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 16, gap: 12 },
    statBox: {
        flex: 1, backgroundColor: 'rgba(255,255,255,0.06)',
        borderRadius: 12, paddingVertical: 14, alignItems: 'center',
    },
    statNum: { color: '#F4A574', fontSize: 20, fontWeight: 'bold' },
    statLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11, marginTop: 2 },
    sectionTitle: { color: 'white', fontSize: 14, fontWeight: '600', marginTop: 24, marginHorizontal: 20, marginBottom: 12 },
    grid: { paddingHorizontal: 20, paddingBottom: 20 },
    gridItem: { width: PIN_SIZE, height: PIN_SIZE, margin: 4 },
    gridImage: { width: '100%', height: '100%', borderRadius: 8 },
    gridPlaceholder: { backgroundColor: 'rgba(255,255,255,0.06)' },
})