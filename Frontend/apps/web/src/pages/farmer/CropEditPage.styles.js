/**
 * Documento: estilos de la edición de cultivo web.
 * Dos columnas (formulario y ubicación) con las acciones al pie.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        page: {
            flex: 1,
            minHeight: 0,
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            gap: spacing.lg,
            padding: spacing.xl,
        },
        scroll: {
            flex: 1,
            minHeight: 0,
        },
        scrollContent: {
            gap: spacing.lg,
            paddingBottom: spacing.md,
        },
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
            paddingVertical: spacing.md,
            backgroundColor: colors.background,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        action: {
            flexGrow: 1,
            flexBasis: 280,
        },
        empty: {
            gap: spacing.md,
        },
    });
