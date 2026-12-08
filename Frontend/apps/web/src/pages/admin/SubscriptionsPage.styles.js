/**
 * Documento: estilos de la página de suscripciones.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        header: {
            gap: spacing.xs,
        },
        summary: {
            alignSelf: 'flex-start',
            gap: spacing.xs,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.lg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
    });
