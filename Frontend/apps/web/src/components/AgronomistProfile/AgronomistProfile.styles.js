/**
 * Documento: estilos de la tarjeta del perfil del agrónomo.
 * Encabezado con nombre y disponibilidad, y una rejilla de dos datos.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        card: {
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.md,
        },
        title: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        grid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.md,
        },
        item: {
            minWidth: 160,
            gap: spacing.xs / 2,
        },
        form: {
            gap: spacing.md,
        },
        field: {
            gap: spacing.xs / 2,
        },
        availabilityRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
        },
    });
