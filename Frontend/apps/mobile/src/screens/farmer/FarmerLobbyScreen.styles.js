/**
 * Documento: estilos del inicio del agricultor.
 * Fondo claro con una tarjeta principal de diagnóstico.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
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
            borderWidth: 1,
            borderColor: colors.borderSoft,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        cardIcon: {
            width: spacing.xxl,
            height: spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.lg,
            backgroundColor: colors.primary,
        },
    });
