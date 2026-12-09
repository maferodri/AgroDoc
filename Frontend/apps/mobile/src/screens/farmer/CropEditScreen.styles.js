/**
 * Documento: estilos de la edición de cultivo móvil.
 * Formulario con ubicación de solo lectura y pie fijo de acciones.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.lg,
            padding: spacing.lg,
            paddingBottom: spacing.xl,
        },
        field: {
            gap: spacing.xs,
        },
        locationCard: {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.borderSoft,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        readonlyCard: {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.borderSoft,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        readonlyRow: {
            gap: spacing.xs,
        },
        locationNote: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingBottom: spacing.xs,
        },
        footer: {
            gap: spacing.sm,
            paddingTop: spacing.md,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.borderSoft,
            backgroundColor: colors.surface,
        },
    });
