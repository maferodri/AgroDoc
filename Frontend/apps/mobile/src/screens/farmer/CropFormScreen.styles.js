/**
 * Documento: estilos del alta de cultivo móvil.
 * Formulario con recuadro de ubicación, pie fijo y hojas inferiores.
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
        select: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.xs,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.input,
            backgroundColor: colors.background,
            paddingVertical: spacing.buttonY,
            paddingHorizontal: spacing.buttonX,
        },
        pressed: {
            opacity: 0.85,
        },
        locationCard: {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        map: {
            height: spacing.xxl * 4,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            borderRadius: radius.md,
            backgroundColor: colors.track,
        },
        footer: {
            gap: spacing.sm,
            paddingTop: spacing.md,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.background,
        },
        backdrop: {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
        },
        sheet: {
            gap: spacing.md,
            padding: spacing.lg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            backgroundColor: colors.background,
        },
        sheetIcon: {
            alignSelf: 'center',
            width: spacing.xxl * 2,
            height: spacing.xxl * 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.primary,
        },
        dropdown: {
            padding: spacing.xs,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.background,
        },
        dropdownMessage: {
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.sm,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.md,
        },
        optionSelected: {
            backgroundColor: colors.surface,
        },
    });
