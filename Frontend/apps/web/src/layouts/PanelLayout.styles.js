/**
 * Documento: estilos del layout de panel web.
 * Barra lateral fija y área de contenido centrada con ancho máximo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            flexDirection: 'row',
            minHeight: '100vh',
            backgroundColor: colors.background,
        },
        sidebar: {
            width: 320,
            borderRightWidth: 1,
            borderRightColor: colors.border,
        },
        main: {
            flex: 1,
            backgroundColor: colors.background,
        },
        scroll: {
            flex: 1,
        },
        content: {
            width: '100%',
            maxWidth: 1120,
            alignSelf: 'center',
            padding: spacing.lg,
            gap: spacing.lg,
        },
        // Contenido de cada sección del panel: entra desde abajo al montarse
        // (la `key` con la ruta reinicia la animación al navegar).
        transition: {
            gap: spacing.lg,
            animationKeyframes: {
                '0%': { opacity: 0, transform: [{ translateY: 12 }] },
                '100%': { opacity: 1, transform: [{ translateY: 0 }] },
            },
            animationDuration: '240ms',
            animationTimingFunction: 'ease-out',
        },
    });
