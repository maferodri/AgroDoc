/**
 * Documento: estilos del detalle de diagnóstico.
 * La foto ocupa un bloque fijo y los tratamientos se listan en tarjetas.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        container: {
            gap: spacing.md,
        },
        photo: {
            height: 320,
            borderRadius: radius.card,
            overflow: 'hidden',
        },
        section: {
            gap: spacing.sm,
        },
        card: {
            gap: spacing.xs,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.background,
        },
        cardHeader: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        flex: {
            flex: 1,
        },
    });
