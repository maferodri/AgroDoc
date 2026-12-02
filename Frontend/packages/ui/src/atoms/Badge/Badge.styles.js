/**
 * Documento: estilos del átomo Badge.
 * Cada variante usa solo colores semánticos del tema; las variantes suaves
 * sirven para roles y estados dentro de listas.
 */
import { StyleSheet } from 'react-native';

export const BADGE_VARIANTS = [
    'healthy',
    'warning',
    'danger',
    'premium',
    'active',
    'inactive',
    'farmer',
    'agronomist',
    'admin',
];

export const getStyles = ({ colors, spacing, radius, typography }) => {
    const base = StyleSheet.create({
        badge: {
            flexDirection: 'row',
            alignItems: 'center',
            alignSelf: 'flex-start',
            gap: spacing.xs / 2,
            paddingVertical: spacing.xs / 2,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.badge,
        },
        dot: {
            width: spacing.xs,
            height: spacing.xs,
            borderRadius: radius.badge,
        },
        label: {
            fontSize: typography.caption.fontSize,
            fontWeight: typography.fontWeight.bold,
        },
    });

    const variant = StyleSheet.create({
        healthy: {
            backgroundColor: colors.success,
            color: colors.textOnPrimary,
        },
        warning: {
            backgroundColor: colors.warning,
            color: colors.text,
        },
        danger: {
            backgroundColor: colors.danger,
            color: colors.textOnPrimary,
        },
        premium: {
            backgroundColor: colors.special,
            color: colors.textOnPrimary,
        },
        active: {
            backgroundColor: colors.successSoft,
            color: colors.success,
            dotColor: colors.primary,
        },
        inactive: {
            backgroundColor: colors.dangerSoft,
            color: colors.danger,
            dotColor: colors.danger,
        },
        farmer: {
            backgroundColor: colors.successSoft,
            color: colors.success,
        },
        agronomist: {
            backgroundColor: colors.infoSoft,
            color: colors.special,
        },
        admin: {
            backgroundColor: colors.neutralSoft,
            color: colors.text,
        },
    });

    return { ...base, variant };
};
