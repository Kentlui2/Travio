import { useState } from 'react'
import {
    View, Text, TextInput, TouchableOpacity,
    ActivityIndicator, KeyboardAvoidingView,
    Platform, StyleSheet
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase'

export default function Register() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const router = useRouter()

    const handleRegister = async () => {
        setLoading(true)
        setError('')
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { username } }
        })
        if (error) setError(error.message)
        setLoading(false)
    }

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.inner}>
                <View style={styles.logoContainer}>
                    <Text style={styles.logo}>Travio</Text>
                    <Text style={styles.tagline}>Start your travel story</Text>
                </View>

                <View style={styles.fields}>
                    <TextInput
                        style={styles.input}
                        placeholder="Username"
                        placeholderTextColor="rgba(255,255,255,0.3)"
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Email"
                        placeholderTextColor="rgba(255,255,255,0.3)"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Password"
                        placeholderTextColor="rgba(255,255,255,0.3)"
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />
                </View>

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <TouchableOpacity
                    style={styles.button}
                    onPress={handleRegister}
                    disabled={loading}
                >
                    {loading
                        ? <ActivityIndicator color="white" />
                        : <Text style={styles.buttonText}>Create Account</Text>
                    }
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.link}
                    onPress={() => router.back()}
                >
                    <Text style={styles.linkText}>
                        Already have an account? <Text style={styles.linkAccent}>Log in</Text>
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#0D0D1A' },
    inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
    logoContainer: { marginBottom: 40 },
    logo: { fontSize: 40, fontWeight: 'bold', color: '#F4A574', fontStyle: 'italic' },
    tagline: { fontSize: 14, color: 'rgba(255,255,255,0.4)', marginTop: 4 },
    fields: { gap: 12 },
    input: {
        backgroundColor: 'rgba(255,255,255,0.08)',
        color: 'white',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 14,
        marginBottom: 12,
    },
    error: { color: '#f87171', fontSize: 12, marginTop: 8 },
    button: {
        backgroundColor: '#E85D26',
        borderRadius: 12,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 24,
    },
    buttonText: { color: 'white', fontWeight: '600', fontSize: 14 },
    link: { marginTop: 16, alignItems: 'center' },
    linkText: { color: 'rgba(255,255,255,0.4)', fontSize: 14 },
    linkAccent: { color: '#F4A574' },
})