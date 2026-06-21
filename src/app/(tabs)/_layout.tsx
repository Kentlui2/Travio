import { Tabs, useRouter } from 'expo-router'
import { Map, Compass, User, Plus } from 'lucide-react-native'
import { useTheme } from '@/lib/theme-context'
import { BlurView } from 'expo-blur'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { CreatePinProvider, useCreatePin } from '@/lib/create-pin-context'
import CreatePinModal from './create-pin'

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
    const { theme, isDark } = useTheme()
    const { openCreatePin } = useCreatePin()

    const currentRouteName = state.routes[state.index].name
    const hiddenOnRoutes = ['pick-location', 'create-pin']

    if (hiddenOnRoutes.includes(currentRouteName)) {
        return null
    }

    const icons: Record<string, any> = {
        index: Map,
        explore: Compass,
        profile: User,
    }

    const visibleRoutes = state.routes.filter((r) => icons[r.name])

    return (
        <View style={styles.wrapper} pointerEvents="box-none">
            <View style={[styles.pill, { borderColor: theme.glassBorder }]}>
                <BlurView intensity={80} tint={isDark ? 'dark' : 'light'} style={styles.blurFill} />
                <View style={styles.iconRow}>
                    {visibleRoutes.map((route) => {
                        const Icon = icons[route.name]
                        const isFocused = state.routes[state.index].key === route.key

                        return (
                            <TouchableOpacity
                                key={route.key}
                                onPress={() => navigation.navigate(route.name)}
                                style={[styles.iconWrap, isFocused && { backgroundColor: theme.primary }]}
                                activeOpacity={0.8}
                            >
                                <Icon size={20} color={isFocused ? '#FFFFFF' : theme.textSecondary} strokeWidth={2} />
                            </TouchableOpacity>
                        )
                    })}
                </View>
            </View>

            <TouchableOpacity
                style={[styles.fab, { backgroundColor: theme.primary, shadowColor: theme.primary }]}
                onPress={openCreatePin}
                activeOpacity={0.85}
            >
                <Plus size={24} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
        </View>
    )
}

export default function TabsLayout() {
    return (
        <CreatePinProvider>
            <Tabs
                tabBar={(props) => <CustomTabBar {...props} />}
                screenOptions={{ headerShown: false }}
            >
                <Tabs.Screen name="index" options={{ title: 'Map' }} />
                <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
                <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
                <Tabs.Screen name="pick-location" options={{ href: null }} />
            </Tabs>
            <CreatePinModal />
        </CreatePinProvider>
    )
}

const styles = StyleSheet.create({
    wrapper: {
        position: 'absolute',
        bottom: 28,
        left: 20,
        right: 20,
        height: 58,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    pill: {
        flex: 1,
        height: 58,
        borderRadius: 29,
        borderWidth: 1,
        overflow: 'hidden',
        marginRight: 14,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
    },
    blurFill: {
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
    },
    iconRow: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-evenly',
    },
    iconWrap: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    fab: {
        width: 58,
        height: 58,
        borderRadius: 29,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOpacity: 0.4,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 12,
    },
})