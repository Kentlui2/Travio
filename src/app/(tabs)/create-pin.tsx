import { useState, useEffect, useCallback } from 'react'
import {
    View, Text, TouchableOpacity, Image,
    StyleSheet, ActivityIndicator, ScrollView,
    TextInput, Alert, Modal, Dimensions
} from 'react-native'
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '@/lib/supabase'
import { getCurrentLocationAndPlace, uploadPinPhoto, createPin } from '@/lib/pins'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import {
    Camera as CameraIcon, ImageIcon, MapPin, Star,
    Globe, Lock, X, ChevronLeft, Check
} from 'lucide-react-native'
import { useCreatePin } from '@/lib/create-pin-context'


const { height: SCREEN_HEIGHT } = Dimensions.get('window')

const STEPS = ['photo', 'location', 'details', 'confirm'] as const
type Step = typeof STEPS[number]

const INITIAL_STATE = {
    photoUri: null as string | null,
    placeName: '',
    caption: '',
    rating: 0,
    isPublic: false,
    coords: null as { latitude: number; longitude: number } | null,
}

export default function CreatePin() {
    const router = useRouter()
    const { theme } = useTheme()
    const { isOpen, closeCreatePin } = useCreatePin()
    const params = useLocalSearchParams<{ latitude?: string; longitude?: string; placeName?: string }>()


    const [step, setStep] = useState<Step>('photo')
    const [form, setForm] = useState(INITIAL_STATE)
    const [loading, setLoading] = useState(false)
    const [locating, setLocating] = useState(false)

    // Reset form every time this screen is freshly focused after a save
    useFocusEffect(
        useCallback(() => {
            return () => {
                // cleanup happens on blur — nothing needed here
            }
        }, [])
    )

    useEffect(() => {
        if (params.latitude && params.longitude) {
            setForm((prev) => ({
                ...prev,
                coords: {
                    latitude: parseFloat(params.latitude!),
                    longitude: parseFloat(params.longitude!),
                },
                placeName: params.placeName || prev.placeName,
            }))
        }
    }, [params.latitude, params.longitude])

    const resetForm = () => {
        setForm(INITIAL_STATE)
        setStep('photo')
    }

    const handleClose = () => {
        resetForm()
        closeCreatePin()
    }

    const pickPhoto = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 })
        if (!result.canceled) {
            setForm((prev) => ({ ...prev, photoUri: result.assets[0].uri }))
            if (!form.coords) detectLocation()
        }
    }

    const takePhoto = async () => {
        const result = await ImagePicker.launchCameraAsync({ quality: 0.7 })
        if (!result.canceled) {
            setForm((prev) => ({ ...prev, photoUri: result.assets[0].uri }))
            if (!form.coords) detectLocation()
        }
    }

    const detectLocation = async () => {
        setLocating(true)
        try {
            const { latitude, longitude, placeName } = await getCurrentLocationAndPlace()
            setForm((prev) => ({ ...prev, coords: { latitude, longitude }, placeName }))
        } catch {
            Alert.alert('Location error', 'Could not detect your location.')
        }
        setLocating(false)
    }

    const goNext = () => {
        if (step === 'photo' && !form.photoUri) {
            Alert.alert('Photo required', 'Please add a photo first.')
            return
        }
        if (step === 'location' && !form.coords) {
            Alert.alert('Location missing', 'Please wait for location to be detected.')
            return
        }
        const currentIndex = STEPS.indexOf(step)
        setStep(STEPS[currentIndex + 1])
    }

    const goBack = () => {
        const currentIndex = STEPS.indexOf(step)
        if (currentIndex === 0) {
            handleClose()
        } else {
            setStep(STEPS[currentIndex - 1])
        }
    }

    const handleSave = async () => {
        if (!form.photoUri || !form.coords) return

        setLoading(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) throw new Error('Not logged in')

            const photoUrl = await uploadPinPhoto(form.photoUri, user.id)

            await createPin({
                userId: user.id,
                latitude: form.coords.latitude,
                longitude: form.coords.longitude,
                placeName: form.placeName,
                photoUrl,
                caption: form.caption || undefined,
                rating: form.rating || undefined,
                isWishlist: false,
                isPublic: form.isPublic,
            })

            resetForm()
            closeCreatePin()
        } catch (err: any) {
            Alert.alert('Error', err.message)
        }
        setLoading(false)
    }

    return (
        <Modal
            visible={isOpen}
            transparent
            animationType="fade"
            onRequestClose={handleClose}
        >
            <View style={styles.modalBackdrop}>
                <View style={[styles.modalCard, { backgroundColor: theme.background, borderColor: theme.surfaceBorder }]}>
                    {/* Header with step indicator */}
                    <View style={styles.header}>
                        <TouchableOpacity onPress={goBack} style={styles.headerBtn}>
                            {step === 'photo'
                                ? <X size={20} color={theme.textPrimary} />
                                : <ChevronLeft size={20} color={theme.textPrimary} />
                            }
                        </TouchableOpacity>

                        <View style={styles.stepDots}>
                            {STEPS.map((s) => (
                                <View
                                    key={s}
                                    style={[
                                        styles.dot,
                                        { backgroundColor: s === step ? theme.primary : theme.surfaceBorder },
                                    ]}
                                />
                            ))}
                        </View>

                        <View style={styles.headerBtn} />
                    </View>

                    <View style={styles.content}>
                        {step === 'photo' && (
                            <PhotoStep form={form} theme={theme} onTakePhoto={takePhoto} onPickPhoto={pickPhoto} />
                        )}
                        {step === 'location' && (
                            <LocationStep
                                form={form}
                                theme={theme}
                                locating={locating}
                                onChangePlaceName={(name: string) => setForm((prev) => ({ ...prev, placeName: name }))}
                                onPickDifferent={() => router.push('/(tabs)/pick-location')}
                            />
                        )}
                        {step === 'details' && (
                            <DetailsStep
                                form={form}
                                theme={theme}
                                onCaptionChange={(caption: string) => setForm((prev) => ({ ...prev, caption }))}
                                onRatingChange={(rating: number) => setForm((prev) => ({ ...prev, rating }))}
                                onTogglePublic={() => setForm((prev) => ({ ...prev, isPublic: !prev.isPublic }))}
                            />
                        )}
                        {step === 'confirm' && (
                            <ConfirmStep form={form} theme={theme} />
                        )}
                    </View>

                    {/* Footer action */}
                    <View style={styles.footer}>
                        {step === 'confirm' ? (
                            <TouchableOpacity
                                style={[styles.primaryBtn, { backgroundColor: theme.primary }, loading && { opacity: 0.6 }]}
                                onPress={handleSave}
                                disabled={loading}
                            >
                                {loading
                                    ? <ActivityIndicator color="#FFFFFF" />
                                    : (
                                        <>
                                            <Check size={18} color="#FFFFFF" />
                                            <Text style={styles.primaryBtnText}>Save Pin</Text>
                                        </>
                                    )
                                }
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity
                                style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                                onPress={goNext}
                            >
                                <Text style={styles.primaryBtnText}>Continue</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        </Modal>
    )
}

// ---- Step components ----

function PhotoStep({ form, theme, onTakePhoto, onPickPhoto }: any) {
    return (
        <View>
            <Text style={[styles.stepTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Add a photo
            </Text>
            <Text style={[styles.stepSubtitle, { color: theme.textSecondary }]}>
                This is the memory that'll show up on your map
            </Text>

            {form.photoUri ? (
                <Image source={{ uri: form.photoUri }} style={styles.photoPreview} />
            ) : (
                <View style={styles.photoButtons}>
                    <TouchableOpacity
                        style={[styles.photoBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                        onPress={onTakePhoto}
                    >
                        <CameraIcon size={26} color={theme.textPrimary} />
                        <Text style={[styles.photoBtnText, { color: theme.textPrimary }]}>Take Photo</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.photoBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                        onPress={onPickPhoto}
                    >
                        <ImageIcon size={26} color={theme.textPrimary} />
                        <Text style={[styles.photoBtnText, { color: theme.textPrimary }]}>Choose Photo</Text>
                    </TouchableOpacity>
                </View>
            )}

            {form.photoUri && (
                <TouchableOpacity onPress={onPickPhoto} style={{ marginTop: 14, alignSelf: 'center' }}>
                    <Text style={{ color: theme.primary, fontFamily: fonts.body, fontSize: 13 }}>Change photo</Text>
                </TouchableOpacity>
            )}
        </View>
    )
}

function LocationStep({ form, theme, locating, onChangePlaceName, onPickDifferent }: any) {
    return (
        <View>
            <Text style={[styles.stepTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Confirm location
            </Text>
            <Text style={[styles.stepSubtitle, { color: theme.textSecondary }]}>
                Where was this memory made?
            </Text>

            {locating ? (
                <View style={styles.locatingRow}>
                    <ActivityIndicator color={theme.primary} size="small" />
                    <Text style={[styles.locatingText, { color: theme.textSecondary }]}>Detecting location...</Text>
                </View>
            ) : (
                <View style={[styles.placeRow, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}>
                    <MapPin size={16} color={theme.primary} />
                    <TextInput
                        style={[styles.placeInput, { color: theme.textPrimary }]}
                        value={form.placeName}
                        onChangeText={onChangePlaceName}
                    />
                </View>
            )}

            <TouchableOpacity style={styles.changeLocationBtn} onPress={onPickDifferent}>
                <Text style={{ color: theme.primary, fontFamily: fonts.body, fontSize: 13 }}>
                    Not here? Choose a different location
                </Text>
            </TouchableOpacity>
        </View>
    )
}

function DetailsStep({ form, theme, onCaptionChange, onRatingChange, onTogglePublic }: any) {
    return (
        <View>
            <Text style={[styles.stepTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Add details
            </Text>
            <Text style={[styles.stepSubtitle, { color: theme.textSecondary }]}>
                Optional — make it personal
            </Text>

            <TextInput
                style={[styles.captionInput, { backgroundColor: theme.surface, color: theme.textPrimary, borderColor: theme.surfaceBorder }]}
                placeholder="Add a caption..."
                placeholderTextColor={theme.textSecondary}
                value={form.caption}
                onChangeText={onCaptionChange}
                multiline
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Rating</Text>
            <View style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => onRatingChange(star)}>
                        <Star size={28} color={theme.primary} fill={star <= form.rating ? theme.primary : 'transparent'} />
                    </TouchableOpacity>
                ))}
            </View>

            <TouchableOpacity
                style={[styles.publicToggle, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                onPress={onTogglePublic}
            >
                {form.isPublic ? <Globe size={16} color={theme.success} /> : <Lock size={16} color={theme.textSecondary} />}
                <Text style={[styles.publicText, { color: theme.textPrimary }]}>
                    {form.isPublic ? 'Public — visible in Explore' : 'Private — only you can see this'}
                </Text>
            </TouchableOpacity>
        </View>
    )
}

function ConfirmStep({ form, theme }: any) {
    return (
        <View>
            <Text style={[styles.stepTitle, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                Review
            </Text>
            <Text style={[styles.stepSubtitle, { color: theme.textSecondary }]}>
                Looks good? Save it to your map
            </Text>

            {form.photoUri && <Image source={{ uri: form.photoUri }} style={styles.confirmPhoto} />}

            <Text style={[styles.confirmPlace, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                {form.placeName}
            </Text>

            {form.rating > 0 && (
                <View style={styles.ratingRow}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={16} color={theme.primary} fill={i <= form.rating ? theme.primary : 'transparent'} />
                    ))}
                </View>
            )}

            {form.caption && (
                <Text style={[styles.confirmCaption, { color: theme.textPrimary }]}>{form.caption}</Text>
            )}

            <View style={styles.confirmVisibility}>
                {form.isPublic ? <Globe size={14} color={theme.success} /> : <Lock size={14} color={theme.textSecondary} />}
                <Text style={[styles.confirmVisibilityText, { color: theme.textSecondary }]}>
                    {form.isPublic ? 'Public' : 'Private'}
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    modalBackdrop: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    modalCard: {
        width: '100%',
        maxWidth: 380,
        borderRadius: 24,
        borderWidth: 1,
        overflow: 'hidden',
    },

    header: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8,
    },
    headerBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
    stepDots: { flexDirection: 'row', gap: 6 },
    dot: { width: 7, height: 7, borderRadius: 4 },

    content: { padding: 20 },
    stepTitle: { fontSize: 22, marginBottom: 4 },
    stepSubtitle: { fontFamily: fonts.body, fontSize: 13, marginBottom: 20 },

    photoButtons: { flexDirection: 'row', gap: 12 },
    photoBtn: {
        flex: 1, gap: 10, borderRadius: 16, paddingVertical: 28,
        alignItems: 'center', justifyContent: 'center', borderWidth: 1,
    },
    photoBtnText: { fontFamily: fonts.body, fontSize: 13 },
    photoPreview: { width: '100%', height: 220, borderRadius: 16 },

    locatingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
    locatingText: { fontFamily: fonts.body, fontSize: 13 },
    placeRow: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1,
    },
    placeInput: { fontFamily: fonts.body, fontSize: 15, flex: 1 },
    changeLocationBtn: { marginTop: 16, alignSelf: 'center' },

    captionInput: {
        borderRadius: 14, padding: 16, fontFamily: fonts.body, fontSize: 14,
        minHeight: 80, marginBottom: 20, textAlignVertical: 'top', borderWidth: 1,
    },
    fieldLabel: { fontFamily: fonts.bodyMedium, fontSize: 12, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 },
    ratingRow: { flexDirection: 'row', gap: 8, marginBottom: 20 },
    publicToggle: {
        flexDirection: 'row', gap: 10, borderRadius: 14, padding: 16,
        alignItems: 'center', borderWidth: 1,
    },
    publicText: { fontFamily: fonts.body, fontSize: 14 },

    confirmPhoto: { width: '100%', height: 180, borderRadius: 16, marginBottom: 16 },
    confirmPlace: { fontSize: 20, marginBottom: 8 },
    confirmCaption: { fontFamily: fonts.displayMedium, fontStyle: 'italic', fontSize: 14, marginTop: 12, lineHeight: 20 },
    confirmVisibility: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 16 },
    confirmVisibilityText: { fontFamily: fonts.body, fontSize: 12 },

    footer: { padding: 20, paddingTop: 8 },
    primaryBtn: {
        flexDirection: 'row', gap: 8, borderRadius: 14, paddingVertical: 15,
        alignItems: 'center', justifyContent: 'center',
    },
    primaryBtnText: { color: '#FFFFFF', fontFamily: fonts.bodySemiBold, fontSize: 15 },
})