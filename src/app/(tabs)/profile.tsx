import { useState, useCallback } from 'react'
import { View, Text, StyleSheet, Image, FlatList, TouchableOpacity, Dimensions } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import Mapbox, { Camera, MapView, PointAnnotation } from '@rnmapbox/maps'
import { supabase } from '@/lib/supabase'
import { getUserPins, getProfileStats } from '@/lib/pins'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { LogOut } from 'lucide-react-native'
import ThemeToggle from '@/components/ThemeToggle'

const { width } = Dimensions.get('window')

type Pin = {
    id: string
    latitude: number
    longitude: number
    is_wishlist: boolean
    pin_photos: { photo_url: string }[]
}

export default function ProfileScreen() {
    const { theme, isDark } = useTheme()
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
        <View style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.header}>
                <View>
                    <Text style={[styles.greeting, { color: theme.textSecondary }]}>Hey there,</Text>
                    <Text style={[styles.username, { color: theme.textPrimary, fontFamily: fonts.display }]}>{username}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <ThemeToggle />
                    <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
                        <LogOut size={18} color={theme.primary} />
                    </TouchableOpacity>
                </View>
            </View>



            <View style={styles.mapContainer}>
                <MapView
                    style={styles.map}
                    styleURL={isDark ? Mapbox.StyleURL.Dark : Mapbox.StyleURL.Light}
                    scrollEnabled={false}
                    zoomEnabled={false}
                    pitchEnabled={false}
                >
                    <Camera zoomLevel={2} centerCoordinate={[121, 13]} />
                    {pins.map((pin) => (
                        <PointAnnotation key={pin.id} id={pin.id} coordinate={[pin.longitude, pin.latitude]}>
                            <View style={[styles.miniPin, { backgroundColor: theme.primary, borderColor: theme.background }]} />
                        </PointAnnotation>
                    ))}
                </MapView>
            </View>

            <View style={styles.statsRow}>
                <View style={[styles.statBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.statNum, { color: theme.primary }]}>{stats.visited}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Visited</Text>
                </View>
                <View style={[styles.statBox, { backgroundColor: theme.surface }]}>
                    <Text style={[styles.statNum, { color: theme.primary }]}>{stats.total}</Text>
                    <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Total Pins</Text>
                </View>
            </View>

            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Recent Pins</Text>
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
                            <View style={[styles.gridImage, { backgroundColor: theme.surface }]} />
                        )}
                    </View>
                )}
            />
        </View>
    )
}

const PIN_SIZE = (width - 48) / 3

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        paddingHorizontal: 20, paddingTop: 60, paddingBottom: 16,
    },
    greeting: { fontFamily: fonts.body, fontSize: 13 },
    username: { fontSize: 20 },
    logoutBtn: { padding: 6 },
    mapContainer: { height: 180, marginHorizontal: 20, borderRadius: 16, overflow: 'hidden' },
    map: { flex: 1 },
    miniPin: { width: 10, height: 10, borderRadius: 5, borderWidth: 1 },
    statsRow: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 16, gap: 12 },
    statBox: { flex: 1, borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    statNum: { fontFamily: fonts.bodySemiBold, fontSize: 20 },
    statLabel: { fontFamily: fonts.body, fontSize: 11, marginTop: 2 },
    sectionTitle: { fontFamily: fonts.bodySemiBold, fontSize: 14, marginTop: 24, marginHorizontal: 20, marginBottom: 12 },
    grid: { paddingHorizontal: 20, paddingBottom: 100 },
    gridItem: { width: PIN_SIZE, height: PIN_SIZE, margin: 4 },
    gridImage: { width: '100%', height: '100%', borderRadius: 8 },
})