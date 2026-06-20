import { useState, useEffect } from 'react'
import {
    View, Text, TouchableOpacity, Image,
    StyleSheet, ActivityIndicator, ScrollView,
    TextInput, Alert
} from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { getCurrentLocationAndPlace, uploadPinPhoto, createPin } from '@/lib/pins'
import { colors, fonts } from '@/constants/theme'

export default function CreatePin() {
    const router = useRouter()
    const params = useLocalSearchParams<{ latitude?: string; longitude?: string; placeName?: string }>()

    const [photoUri, setPhotoUri] = useState<string | null>(null)
    const [placeName, setPlaceName] = useState('')
    const [caption, setCaption] = useState('')
    const [rating, setRating] = useState(0)
    const [isPublic, setIsPublic] = useState(false)
    const [loading, setLoading] = useState(false)
    const [locating, setLocating] = useState(false)
    const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null)

    // If returning from the location picker, use those params instead of GPS
    useEffect(() => {
        if (params.latitude && params.longitude) {
            setCoords({
                latitude: parseFloat(params.latitude),
                longitude: parseFloat(params.longitude),
            })
            setPlaceName(params.placeName || '')
        }
    }, [params.latitude, params.longitude])

    const pickPhoto = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.7,
        })

        if (!result.canceled) {
            setPhotoUri(result.assets[0].uri)
            if (!coords) detectLocation()
        }
    }

    const takePhoto = async () => {
        const result = await ImagePicker.launchCameraAsync({
            quality: 0.7,
        })

        if (!result.canceled) {
            setPhotoUri(result.assets[0].uri)
            if (!coords) detectLocation()
        }
    }

    const detectLocation = async () => {
        setLocating(true)
        try {
            const { latitude, longitude, placeName } = await getCurrentLocationAndPlace()
            setCoords({ latitude, longitude })
            setPlaceName(placeName)
        } catch (err) {
            Alert.alert('Location error', 'Could not detect your location.')
        }
        setLocating(false)
    }

    const handleSave = async () => {
        if (!photoUri) {
            Alert.alert('Photo required', 'Please add a photo first.')
            return
        }
        if (!coords) {
            Alert.alert('Location missing', 'Please wait for location to be detected.')
            return
        }

        setLoading(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Not logged in')

            const photoUrl = await uploadPinPhoto(photoUri, user.id)

            await createPin({
                userId: user.id,
                latitude: coords.latitude,
                longitude: coords.longitude,
                placeName,
                photoUrl,
                caption: caption || undefined,
                rating: rating || undefined,
                isWishlist: false,
                isPublic,
            })

            Alert.alert('Pin saved!', 'Your memory has been added to the map.')
            router.replace('/(tabs)')
        } catch (err: any) {
            Alert.alert('Error', err.message)
        }
        setLoading(false)
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.title}>Mark My Visit</Text>

            {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.photoPreview} />
            ) : (
                <View style={styles.photoButtons}>
                    <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
                        <Text style={styles.photoBtnText}>📷 Take Photo</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.photoBtn} onPress={pickPhoto}>
                        <Text style={styles.photoBtnText}>🖼️ Choose Photo</Text>
                    </TouchableOpacity>
                </View>
            )}

            {locating && (
                <View style={styles.locatingRow}>
                    <ActivityIndicator color={colors.visited} size="small" />
                    <Text style={styles.locatingText}>Detecting location...</Text>
                </View>
            )}

            {placeName && !locating && (
                <View style={styles.placeRow}>
                    <Text style={styles.placeIcon}>📍</Text>
                    <TextInput
                        style={styles.placeInput}
                        value={placeName}
                        onChangeText={setPlaceName}
                    />
                </View>
            )}

            {coords && (
                <TouchableOpacity
                    style={styles.changeLocationBtn}
                    onPress={() => router.push('/(tabs)/pick-location')}
                >
                    <Text style={styles.changeLocationText}>Not here? Choose a different location</Text>
                </TouchableOpacity>
            )}

            <TextInput
                style={styles.captionInput}
                placeholder="Add a caption (optional)"
                placeholderTextColor={colors.textSecondary}
                value={caption}
                onChangeText={setCaption}
                multiline
            />

            <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => setRating(star)}>
                        <Text style={styles.star}>{star <= rating ? '⭐' : '☆'}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity
                style={styles.publicToggle}
                onPress={() => setIsPublic(!isPublic)}
            >
                <Text style={styles.publicText}>
                    {isPublic ? '🌍 Public — visible in Explore' : '🔒 Private — only you can see this'}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.saveBtn, loading && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={loading}
            >
                {loading
                    ? <ActivityIndicator color={colors.white} />
                    : <Text style={styles.saveBtnText}>Save Pin</Text>
                }
            </TouchableOpacity>

            <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
                <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: 20, paddingTop: 60 },
    title: { color: colors.textPrimary, fontFamily: fonts.display, fontSize: 26, marginBottom: 20 },
    photoButtons: { flexDirection: 'row', gap: 12, marginBottom: 20 },
    photoBtn: {
        flex: 1, backgroundColor: colors.surface,
        borderRadius: 12, paddingVertical: 24, alignItems: 'center',
        borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    photoBtnText: { color: colors.textPrimary, fontFamily: fonts.body, fontSize: 13 },
    photoPreview: { width: '100%', height: 220, borderRadius: 12, marginBottom: 20 },
    locatingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
    locatingText: { color: colors.textSecondary, fontFamily: fonts.body, fontSize: 12 },
    placeRow: {
        flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: colors.surface, borderRadius: 12,
        paddingHorizontal: 14, paddingVertical: 10, marginBottom: 10,
        borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    placeIcon: { fontSize: 16 },
    placeInput: { color: colors.textPrimary, fontFamily: fonts.body, fontSize: 14, flex: 1 },
    changeLocationBtn: { marginBottom: 16 },
    changeLocationText: { color: colors.visited, fontFamily: fonts.body, fontSize: 12 },
    captionInput: {
        backgroundColor: colors.surface, color: colors.textPrimary, fontFamily: fonts.body,
        borderRadius: 12, padding: 14, fontSize: 14, minHeight: 70,
        marginBottom: 16, textAlignVertical: 'top',
        borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    ratingRow: { flexDirection: 'row', gap: 6, marginBottom: 16 },
    star: { fontSize: 26 },
    publicToggle: {
        backgroundColor: colors.surface, borderRadius: 12,
        padding: 14, alignItems: 'center', marginBottom: 20,
        borderWidth: 1, borderColor: colors.surfaceBorder,
    },
    publicText: { color: colors.textPrimary, fontFamily: fonts.body, fontSize: 13 },
    saveBtn: {
        backgroundColor: colors.visited, borderRadius: 12,
        paddingVertical: 16, alignItems: 'center', marginBottom: 12,
    },
    saveBtnText: { color: colors.white, fontFamily: fonts.bodySemiBold, fontSize: 14 },
    cancelBtn: { alignItems: 'center', paddingVertical: 8 },
    cancelText: { color: colors.textSecondary, fontFamily: fonts.body, fontSize: 13 },
})