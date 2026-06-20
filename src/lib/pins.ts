import { supabase } from './supabase'
import * as Location from 'expo-location'
import * as Sharing from 'expo-sharing'
import { File, Paths } from 'expo-file-system'

export async function getCurrentLocationAndPlace() {
    const location = await Location.getCurrentPositionAsync({})
    const { latitude, longitude } = location.coords

    const geocode = await Location.reverseGeocodeAsync({ latitude, longitude })
    const place = geocode[0]
    const placeName = place
        ? [place.name, place.city, place.region].filter(Boolean).join(', ')
        : 'Unknown location'

    return { latitude, longitude, placeName }
}

export async function uploadPinPhoto(uri: string, userId: string) {
    const fileExt = uri.split('.').pop() || 'jpg'
    const fileName = `${userId}/${Date.now()}.${fileExt}`

    const formData = new FormData()
    formData.append('file', {
        uri,
        name: fileName,
        type: `image/${fileExt}`,
    } as any)

    const { data, error } = await supabase.storage
        .from('pin-photos')
        .upload(fileName, formData, {
            contentType: `image/${fileExt}`,
        })

    if (error) throw error

    const { data: publicUrlData } = supabase.storage
        .from('pin-photos')
        .getPublicUrl(fileName)

    return publicUrlData.publicUrl
}

export async function getProfileStats(userId: string) {
    const { data: pins, error } = await supabase
        .from('pins')
        .select('is_wishlist, place_name')
        .eq('user_id', userId)

    if (error) throw error

    const visited = pins.filter(p => !p.is_wishlist).length
    const wishlist = pins.filter(p => p.is_wishlist).length

    return { visited, wishlist, total: pins.length }
}

export async function getPublicPinsNearby(latitude: number, longitude: number, radiusKm = 5) {
    // Simple bounding box approach for MVP (good enough before PostGIS)
    const latDelta = radiusKm / 111
    const lonDelta = radiusKm / (111 * Math.cos(latitude * Math.PI / 180))

    const { data, error } = await supabase
        .from('pins')
        .select('*, pin_photos(*), profiles(username)')
        .eq('is_public', true)
        .gte('latitude', latitude - latDelta)
        .lte('latitude', latitude + latDelta)
        .gte('longitude', longitude - lonDelta)
        .lte('longitude', longitude + lonDelta)

    if (error) throw error
    return data
}

export async function sharePin(photoUrl: string, placeName: string, caption?: string) {
    try {
        const file = new File(Paths.document, 'share-photo.jpg')
        await File.downloadFileAsync(photoUrl, file)

        const isAvailable = await Sharing.isAvailableAsync()
        if (!isAvailable) {
            throw new Error('Sharing is not available on this device')
        }

        await Sharing.shareAsync(file.uri, {
            dialogTitle: `Share your memory from ${placeName}`,
            mimeType: 'image/jpeg',
        })
    } catch (err) {
        console.log('Share error:', err)
        throw err
    }
}

export async function searchPlace(query: string) {
    const results = await Location.geocodeAsync(query)
    return results
}

export async function createPin({
    userId,
    latitude,
    longitude,
    placeName,
    photoUrl,
    caption,
    rating,
    isWishlist,
    isPublic,
}: {
    userId: string
    latitude: number
    longitude: number
    placeName: string
    photoUrl: string
    caption?: string
    rating?: number
    isWishlist: boolean
    isPublic: boolean
}) {
    const { data: pin, error: pinError } = await supabase
        .from('pins')
        .insert({
            user_id: userId,
            latitude,
            longitude,
            place_name: placeName,
            rating,
            is_wishlist: isWishlist,
            is_public: isPublic,
        })
        .select()
        .single()

    if (pinError) throw pinError

    const { error: photoError } = await supabase
        .from('pin_photos')
        .insert({
            pin_id: pin.id,
            photo_url: photoUrl,
            caption,
        })

    if (photoError) throw photoError

    return pin
}

export async function getUserPins(userId: string) {
    const { data, error } = await supabase
        .from('pins')
        .select('*, pin_photos(*)')
        .eq('user_id', userId)

    if (error) throw error
    return data
}