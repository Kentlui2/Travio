import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useColorScheme } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { darkTheme, lightTheme, Theme } from '@/constants/theme'

type ThemeContextType = {
    theme: Theme
    isDark: boolean
    toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)
const STORAGE_KEY = 'travio-theme-preference'

export function ThemeProvider({ children }: { children: ReactNode }) {
    const systemScheme = useColorScheme()
    const [isDark, setIsDark] = useState(systemScheme !== 'light')

    useEffect(() => {
        AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
            if (saved === 'dark') setIsDark(true)
            else if (saved === 'light') setIsDark(false)
        })
    }, [])

    const toggleTheme = () => {
        setIsDark((prev) => {
            const next = !prev
            AsyncStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light')
            return next
        })
    }

    const theme = isDark ? darkTheme : lightTheme

    return (
        <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    )
}

export function useTheme() {
    const ctx = useContext(ThemeContext)
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
    return ctx
}