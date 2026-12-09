/**
 * Documento: estilos del historial de diagnósticos móvil.
 * Fondo neutro con tarjetas de seguimiento y la confianza como barra.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.md,
            padding: spacing.lg,
        },
        heading: {
            gap: spacing.xs,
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
        cardHeader: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        cardTitle: {
            flex: 1,
        },
        badgeRow: {
            flexDirection: 'row',
            marginTop: spacing.xs / 2,
        },
        pressed: {
            opacity: 0.7,
        },
    });
