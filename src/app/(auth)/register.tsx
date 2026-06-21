import { useState } from 'react'
import {
    View, Text, TextInput, TouchableOpacity,
    ActivityIndicator, KeyboardAvoidingView,
    Platform, StyleSheet,
} from 'react-native'
import { useRouter } from 'expo-router'
import { supabase } from '@/lib/supabase'
import { useTheme } from '@/lib/theme-context'
import { fonts } from '@/constants/theme'
import { ArrowRight } from 'lucide-react-native'
import Svg, { Path } from 'react-native-svg'
import { signInWithGoogle, signInWithGithub } from '@/lib/supabase'

export default function Register() {
    const router = useRouter()
    const { theme } = useTheme()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [username, setUsername] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const handleRegister = async () => {
        setLoading(true)
        setError('')
        const { error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { username } },
        })
        if (error) setError(error.message)
        setLoading(false)
    }

    const handleGoogleAuth = async () => {
        try {
            await signInWithGoogle()
        } catch (err: any) {
            setError(err.message)
        }
    }

    const handleGithubAuth = async () => {
        try {
            await signInWithGithub()
        } catch (err: any) {
            setError(err.message)
        }
    }

    return (
        <KeyboardAvoidingView
            style={[styles.container, { backgroundColor: theme.background }]}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.inner}>
                <View style={styles.header}>
                    <Text style={[styles.welcome, { color: theme.textPrimary, fontFamily: fonts.display }]}>
                        Get started,
                    </Text>
                    <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                        create your account
                    </Text>
                </View>

                {/* OAuth buttons */}
                <TouchableOpacity
                    style={[styles.oauthBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                    onPress={handleGoogleAuth}
                >
                    <View style={styles.googleIconWrap}>
                        <Text style={styles.googleG}>G</Text>
                    </View>
                    <Text style={[styles.oauthText, { color: theme.textPrimary }]}>Continue with Google</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.oauthBtn, { backgroundColor: theme.surface, borderColor: theme.surfaceBorder }]}
                    onPress={handleGithubAuth}
                >
                    <GithubIcon color={theme.textPrimary} />
                    <Text style={[styles.oauthText, { color: theme.textPrimary }]}>Continue with GitHub</Text>
                </TouchableOpacity>

                {/* Separator */}
                <View style={styles.separator}>
                    <View style={[styles.separatorLine, { backgroundColor: theme.surfaceBorder }]} />
                    <Text style={[styles.separatorText, { color: theme.textSecondary }]}>OR</Text>
                    <View style={[styles.separatorLine, { backgroundColor: theme.surfaceBorder }]} />
                </View>

                {/* Fields */}
                <View style={styles.fields}>
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.surface, color: theme.textPrimary, borderColor: theme.surfaceBorder }]}
                        placeholder="Username"
                        placeholderTextColor={theme.textSecondary}
                        value={username}
                        onChangeText={setUsername}
                        autoCapitalize="none"
                    />
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.surface, color: theme.textPrimary, borderColor: theme.surfaceBorder }]}
                        placeholder="Email"
                        placeholderTextColor={theme.textSecondary}
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <TextInput
                        style={[styles.input, { backgroundColor: theme.surface, color: theme.textPrimary, borderColor: theme.surfaceBorder }]}
                        placeholder="Password"
                        placeholderTextColor={theme.textSecondary}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />
                </View>

                {error ? (
                    <Text style={[styles.error, { color: theme.accent }]}>{error}</Text>
                ) : null}

                <TouchableOpacity
                    style={[styles.continueBtn, { backgroundColor: theme.primary }]}
                    onPress={handleRegister}
                    disabled={loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                    ) : (
                        <>
                            <Text style={styles.continueText}>Create Account</Text>
                            <ArrowRight size={18} color="#FFFFFF" />
                        </>
                    )}
                </TouchableOpacity>

                <TouchableOpacity style={styles.signupLink} onPress={() => router.back()}>
                    <Text style={[styles.signupText, { color: theme.textSecondary }]}>
                        Already have an account?{' '}
                        <Text style={{ color: theme.primary }}>Log in</Text>
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    )
}

function GithubIcon({ color, size = 20 }: { color: string; size?: number }) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
            <Path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
        </Svg>
    )
}

function GoogleIcon() {
    return (
        <View style={styles.googleIconWrap}>
            <Text style={styles.googleG}>G</Text>
        </View>
    )
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
    header: { marginBottom: 32 },
    welcome: { fontSize: 28 },
    subtitle: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },

    oauthBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        borderRadius: 14,
        paddingVertical: 14,
        borderWidth: 1,
        marginBottom: 12,
    },
    oauthText: { fontFamily: fonts.bodyMedium, fontSize: 14 },

    googleIconWrap: {
        width: 20, height: 20, borderRadius: 10,
        backgroundColor: '#4285F4',
        alignItems: 'center', justifyContent: 'center',
    },
    googleG: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

    separator: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 18 },
    separatorLine: { flex: 1, height: 1 },
    separatorText: { fontFamily: fonts.bodyMedium, fontSize: 12 },

    fields: { gap: 12, marginBottom: 8 },
    input: {
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 15,
        fontFamily: fonts.body,
        fontSize: 14,
        borderWidth: 1,
    },
    error: { fontFamily: fonts.body, fontSize: 12, marginTop: 10 },

    continueBtn: {
        flexDirection: 'row',
        gap: 8,
        borderRadius: 14,
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 20,
    },
    continueText: { color: '#FFFFFF', fontFamily: fonts.bodySemiBold, fontSize: 15 },

    signupLink: { marginTop: 18, alignItems: 'center' },
    signupText: { fontFamily: fonts.body, fontSize: 13 },
})