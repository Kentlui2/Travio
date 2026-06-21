import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
})

export const redirectUrl = Linking.createURL('auth/callback')

export async function signInWithGoogle() {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: true,
        },
    })

    if (error) throw error

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl)

    if (result.type === 'success' && result.url) {
        const { url } = result
        const params = new URLSearchParams(url.split('#')[1] || url.split('?')[1])
        const access_token = params.get('access_token')
        const refresh_token = params.get('refresh_token')

        if (access_token && refresh_token) {
            const { error: sessionError } = await supabase.auth.setSession({
                access_token,
                refresh_token,
            })
            if (sessionError) throw sessionError
        }
    }
}

export async function signInWithGithub() {
    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: true,
        },
    })

    if (error) throw error

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl)

    if (result.type === 'success' && result.url) {
        const { url } = result
        const params = new URLSearchParams(url.split('#')[1] || url.split('?')[1])
        const access_token = params.get('access_token')
        const refresh_token = params.get('refresh_token')

        if (access_token && refresh_token) {
            const { error: sessionError } = await supabase.auth.setSession({
                access_token,
                refresh_token,
            })
            if (sessionError) throw sessionError
        }
    }
}