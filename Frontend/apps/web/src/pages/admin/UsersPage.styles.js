/**
 * Documento: estilos de la página de usuarios del administrador.
 * Encabezado, filtros por rol/estado, búsqueda y tabla.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            flexWrap: 'wrap',
        },
        headerText: {
            gap: spacing.xs,
        },
        filters: {
            gap: spacing.sm,
        },
        filterRow: {
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: spacing.sm,
        },
        search: {
            minWidth: 260,
            maxWidth: 360,
            flexGrow: 1,
        },
        chips: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.xs,
        },
        chip: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.badge,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        chipSelected: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        section: {
            gap: spacing.md,
        },
    });
