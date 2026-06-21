import { useRef, useEffect } from 'react'
import { TouchableOpacity, Animated, StyleSheet } from 'react-native'
import { Sun, Moon } from 'lucide-react-native'
import { useTheme } from '@/lib/theme-context'

export default function ThemeToggle() {
    const { isDark, toggleTheme } = useTheme()
    const slideAnim = useRef(new Animated.Value(isDark ? 1 : 0)).current

    useEffect(() => {
        Animated.timing(slideAnim, {
            toValue: isDark ? 1 : 0,
            duration: 250,
            useNativeDriver: true,
        }).start()
    }, [isDark])

    const knobTranslate = slideAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [2, 30],
    })

    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={toggleTheme}
            style={[
                styles.track,
                { backgroundColor: isDark ? '#183153' : '#73C0FC' },
            ]}
        >
            <Sun size={16} color={isDark ? 'rgba(255,255,255,0.4)' : '#FFD43B'} style={styles.sunIcon} />
            <Moon size={16} color={isDark ? '#73C0FC' : 'rgba(255,255,255,0.4)'} style={styles.moonIcon} />
            <Animated.View
                style={[
                    styles.knob,
                    { transform: [{ translateX: knobTranslate }] },
                ]}
            />
        </TouchableOpacity>
    )
}

const styles = StyleSheet.create({
    track: {
        width: 64,
        height: 34,
        borderRadius: 30,
        justifyContent: 'center',
    },
    knob: {
        position: 'absolute',
        width: 30,
        height: 30,
        borderRadius: 20,
        backgroundColor: '#e8e8e8',
        top: 2,
    },
    sunIcon: { position: 'absolute', right: 6, top: 9 },
    moonIcon: { position: 'absolute', left: 6, top: 9 },
})