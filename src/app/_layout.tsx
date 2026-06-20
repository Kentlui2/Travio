import { useEffect, useState } from 'react'
import { Slot, useRouter, useSegments } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { Session } from '@supabase/supabase-js'
import { View, ActivityIndicator, StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { initMapbox } from '@/lib/mapbox'
import { useFonts } from 'expo-font'
import { Fraunces_600SemiBold, Fraunces_500Medium } from '@expo-google-fonts/fraunces'
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter'

initMapbox()

export default function RootLayout() {
    const [session, setSession] = useState<Session | null>(null)
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const segments = useSegments()

    const [fontsLoaded] = useFonts({
        Fraunces_600SemiBold,
        Fraunces_500Medium,
        Inter_400Regular,
        Inter_500Medium,
        Inter_600SemiBold,
    })

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session)
            setLoading(false)
        })

        supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session)
        })
    }, [])

    useEffect(() => {
        if (loading) return
        const inAuthGroup = segments[0] === '(auth)'
        if (!session && !inAuthGroup) {
            router.replace('/(auth)/login')
        } else if (session && inAuthGroup) {
            router.replace('/(tabs)')
        }
    }, [session, loading])

    if (loading || !fontsLoaded) {
        return (
            <GestureHandlerRootView style={{ flex: 1 }}>
                <View style={styles.loading}>
                    <ActivityIndicator color="#E8743B" />
                </View>
            </GestureHandlerRootView>
        )
    }

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <Slot />
        </GestureHandlerRootView>
    )
}

const styles = StyleSheet.create({
    loading: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#16191F',
    }
})