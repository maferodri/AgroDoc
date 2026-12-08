/**
 * Documento: estilos del inicio del agricultor.
 * Fondo claro con una tarjeta principal de diagnóstico.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            flex: 1,
            gap: spacing.lg,
            padding: spacing.lg,
        },
        card: {
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        cardIcon: {
            width: spacing.xxl,
            height: spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.card,
            backgroundColor: colors.primary,
        },
    });
