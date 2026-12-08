/**
 * Documento: estilos de la bandeja de consultas.
 * Encabezado con orden y una rejilla de tarjetas que se adapta al ancho libre.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        container: {
            width: '100%',
            height: '100%',
            maxWidth: 1120,
            alignSelf: 'center',
            gap: spacing.md,
            padding: spacing.lg,
        },
        header: {
            gap: spacing.sm,
        },
        sorts: {
            flexDirection: 'row',
            gap: spacing.xs,
        },
        sortButton: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        sortButtonActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        list: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.md,
            paddingBottom: spacing.lg,
        },
        card: {
            flexBasis: 300,
            flexGrow: 1,
            maxWidth: 480,
            flexDirection: 'row',
            gap: spacing.md,
            padding: spacing.sm,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        cardSelected: {
            borderColor: colors.primary,
        },
        pressed: {
            opacity: 0.9,
        },
        image: {
            width: 96,
            height: 96,
            borderRadius: radius.md,
            backgroundColor: colors.track,
        },
        body: {
            flex: 1,
            gap: spacing.xs / 2,
        },
    });
