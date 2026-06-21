export const palette = {
    indigo: '#5B5FEF',
    indigoDark: '#4A4DD6',
    mint: '#3DDC97',
    coral: '#FF5470',
    white: '#FFFFFF',
    black: '#0E0E14',
}

export const darkTheme = {
    background: '#0E0E14',
    surface: 'rgba(255,255,255,0.06)',
    surfaceElevated: 'rgba(255,255,255,0.10)',
    surfaceBorder: 'rgba(255,255,255,0.10)',
    textPrimary: '#F2F2F7',
    textSecondary: '#9494A6',
    primary: palette.indigo,
    success: palette.mint,
    accent: palette.coral,
    glassBg: 'rgba(20,20,28,0.72)',
    glassBorder: 'rgba(255,255,255,0.08)',
}

export const lightTheme = {
    background: '#F8F8FC',
    surface: 'rgba(14,14,20,0.04)',
    surfaceElevated: 'rgba(14,14,20,0.06)',
    surfaceBorder: 'rgba(14,14,20,0.08)',
    textPrimary: '#16161F',
    textSecondary: '#6B6B7C',
    primary: palette.indigo,
    success: palette.mint,
    accent: palette.coral,
    glassBg: 'rgba(255,255,255,0.72)',
    glassBorder: 'rgba(14,14,20,0.08)',
}

export const fonts = {
    display: 'Fraunces_600SemiBold',
    displayMedium: 'Fraunces_500Medium',
    body: 'Inter_400Regular',
    bodyMedium: 'Inter_500Medium',
    bodySemiBold: 'Inter_600SemiBold',
}

export type Theme = typeof darkTheme