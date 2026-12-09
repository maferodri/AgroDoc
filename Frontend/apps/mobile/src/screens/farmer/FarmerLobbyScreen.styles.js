/**
 * Documento: estilos del inicio del agricultor.
 * Fondo claro con la acción rápida, el resumen de cultivos y el último
 * diagnóstico en tarjetas apiladas.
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
        },
        scroll: {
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
        summaryCard: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        summaryIcon: {
            width: spacing.xxl,
            height: spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.card,
            backgroundColor: colors.background,
        },
        summaryBody: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        arrowRight: {
            transform: [{ rotate: '180deg' }],
        },
        section: {
            gap: spacing.sm,
        },
        diagnosisCard: {
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        diagnosisHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        diagnosisTitle: {
            flex: 1,
        },
        pressed: {
            opacity: 0.7,
        },
    });
