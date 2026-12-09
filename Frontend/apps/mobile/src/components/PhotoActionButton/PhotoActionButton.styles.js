/**
 * Documento: estilos del botón de acción de la vista previa.
 * Píldora con icono y texto centrados, delineada o rellena según la variante.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) => {
    const base = StyleSheet.create({
        container: {
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.button,
            borderWidth: 1.5,
        },
        label: {
            fontWeight: typography.label.fontWeight,
            flexShrink: 1,
        },
        pressed: {
            opacity: 0.85,
        },
        disabled: {
            opacity: 0.5,
        },
    });

    const variant = StyleSheet.create({
        outline: {
            borderColor: colors.primary,
            backgroundColor: colors.surface,
        },
        primary: {
            borderColor: colors.primary,
            backgroundColor: colors.primary,
        },
    });

    return { ...base, variant };
};
