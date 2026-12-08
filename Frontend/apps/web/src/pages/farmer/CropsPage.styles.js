/**
 * Documento: estilos de la página de cultivos web.
 * Dos paneles (barra lateral + contenido) y una lista de tarjetas.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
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
        content: {
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            gap: spacing.lg,
            padding: spacing.xl,
        },
        topBar: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
        },
        account: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
        },
        iconButton: {
            padding: spacing.xs,
            borderRadius: radius.full,
        },
        pressed: {
            opacity: 0.7,
        },
        heading: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.lg,
        },
        headingText: {
            flex: 1,
            minWidth: 280,
            gap: spacing.xs,
        },
        list: {
            gap: spacing.lg,
        },
    });
