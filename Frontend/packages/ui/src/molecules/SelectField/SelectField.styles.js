/**
 * Documento: estilos de la molécula SelectField.
 * Reutiliza los tokens del tema para que el selector se vea igual en web y móvil.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        container: {
            gap: spacing.xs,
        },
        select: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.xs,
            backgroundColor: colors.background,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.input,
            paddingVertical: spacing.buttonY,
            paddingHorizontal: spacing.buttonX,
        },
        pressed: {
            opacity: 0.85,
        },
        disabled: {
            opacity: 0.5,
        },
        dropdown: {
            padding: spacing.xs,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
        },
        message: {
            gap: spacing.xs,
            padding: spacing.sm,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.md,
        },
        optionSelected: {
            backgroundColor: colors.neutralSoft,
        },
    });
