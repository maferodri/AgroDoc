/**
 * Documento: estilos de la edición de cultivo móvil.
 * Formulario con ubicación de solo lectura y pie fijo de acciones.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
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
            backgroundColor: colors.surface,
        },
        readonlyCard: {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        readonlyRow: {
            gap: spacing.xs,
        },
        map: {
            height: spacing.xxl * 4,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            borderRadius: radius.md,
            backgroundColor: colors.track,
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
            borderTopColor: colors.border,
            backgroundColor: colors.background,
        },
    });
