/**
 * Documento: estilos del historial de diagnósticos web.
 * Dos paneles (barra lateral + contenido) con lista de seguimiento y detalle.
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
            gap: spacing.md,
        },
        crumbs: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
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
        list: {
            gap: spacing.md,
        },
        card: {
            gap: spacing.sm,
            padding: spacing.lg,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        cardHeader: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.md,
        },
        flex: {
            flex: 1,
        },
        detail: {
            gap: spacing.md,
            maxWidth: 760,
        },
        backLink: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            alignSelf: 'flex-start',
        },
        image: {
            width: '100%',
            height: 360,
            borderRadius: radius.card,
        },
        section: {
            gap: spacing.sm,
        },
    });
