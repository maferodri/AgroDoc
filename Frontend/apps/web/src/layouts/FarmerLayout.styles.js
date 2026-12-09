/**
 * Documento: estilos del layout del portal del agricultor.
 * Dos paneles (barra lateral + contenido) y el encabezado de cada página.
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
            minHeight: 0,
            backgroundColor: colors.background,
        },
        scroll: {
            flex: 1,
            minHeight: 0,
        },
        fill: {
            flex: 1,
            minHeight: 0,
        },
        content: {
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            gap: spacing.lg,
            padding: spacing.xl,
        },
    });
