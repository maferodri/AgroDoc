/**
 * Documento: estilos de los ajustes del agricultor.
 * Encabezado centrado y secciones (cuenta, preferencias, ayuda y sesión) con
 * tarjetas de filas y el cierre de sesión separado al pie.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.surface,
        },
        content: {
            gap: spacing.lg,
            padding: spacing.lg,
            paddingBottom: spacing.xxl,
        },
        header: {
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.lg,
        },
        section: {
            gap: spacing.sm,
        },
        card: {
            borderRadius: radius.card,
            backgroundColor: colors.background,
            overflow: 'hidden',
        },
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
        },
        rowLabel: {
            flex: 1,
        },
        arrowRight: {
            transform: [{ rotate: '180deg' }],
        },
        pressed: {
            opacity: 0.7,
        },
        logout: {
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.background,
        },
    });
