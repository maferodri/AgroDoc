/**
 * Documento: estilos de la edición de cultivo web.
 * Dos columnas (formulario y ubicación) con las acciones al pie.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        grid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: spacing.lg,
        },
        card: {
            flexGrow: 1,
            flexBasis: 460,
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
        },
        map: {
            height: 260,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.md,
        },
        readonly: {
            gap: spacing.sm,
        },
        readonlyRow: {
            gap: spacing.xs,
        },
        locationNote: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
        },
        actions: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.md,
        },
        action: {
            flexGrow: 1,
            flexBasis: 280,
        },
        empty: {
            gap: spacing.md,
        },
    });
