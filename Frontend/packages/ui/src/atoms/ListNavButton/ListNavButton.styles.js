/**
 * Documento: estilos del átomo ListNavButton.
 * Comparte el borde y la tipografía de los controles de la lista; el estado
 * activo usa el color primario y el deshabilitado se atenúa.
 */
import { StyleSheet } from 'react-native';

export const LIST_NAV_BUTTON_VARIANTS = ['previous', 'next', 'number'];

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        container: {
            minHeight: spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: spacing.sm,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.sm,
            backgroundColor: colors.surface,
        },
        number: {
            minWidth: spacing.xxl,
            paddingHorizontal: 0,
        },
        active: {
            borderColor: colors.primary,
            backgroundColor: colors.primary,
        },
        pressed: {
            opacity: 0.85,
        },
        label: {
            fontSize: typography.body.fontSize,
            fontWeight: typography.fontWeight.medium,
            color: colors.text,
        },
        labelActive: {
            color: colors.textOnPrimary,
        },
        labelDisabled: {
            color: colors.track,
        },
    });
