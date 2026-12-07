/**
 * Documento: estilos del diálogo de cambio de rol.
 * Tarjeta central con encabezado y pie diferenciados, y tarjetas de rol que
 * marcan la selección con borde y fondo del color primario.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, typography }) =>
    StyleSheet.create({
        backdrop: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
            backgroundColor: 'rgba(7, 59, 58, 0.45)',
        },
        card: {
            width: '100%',
            maxWidth: 560,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            boxShadow: `${shadow.modal.offsetX}px ${shadow.modal.offsetY}px ${shadow.modal.blur}px ${shadow.modal.spread}px ${shadow.modal.color}`,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.background,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
        },
        headerText: {
            flex: 1,
            gap: spacing.xs,
        },
        title: {
            fontSize: typography.fontSize.xl,
            fontWeight: typography.fontWeight.bold,
            color: colors.text,
        },
        subtitle: {
            fontSize: typography.body.fontSize,
            color: colors.notselected,
        },
        closeButton: {
            padding: spacing.xs,
            borderRadius: radius.full,
        },
        pressed: {
            opacity: 0.85,
        },
        options: {
            gap: spacing.sm,
            padding: spacing.lg,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
        },
        optionSelected: {
            borderWidth: 2,
            borderColor: colors.primary,
            backgroundColor: colors.successSoft,
        },
        optionDisabled: {
            opacity: 0.45,
        },
        optionIcon: {
            width: spacing.xxl + spacing.xs,
            height: spacing.xxl + spacing.xs,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.background,
        },
        optionIconSelected: {
            backgroundColor: colors.primary,
        },
        optionText: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        optionTitle: {
            fontSize: typography.body.fontSize,
            fontWeight: typography.fontWeight.medium,
            color: colors.text,
        },
        optionDescription: {
            fontSize: typography.body.fontSize,
            color: colors.notselected,
        },
        footer: {
            flexDirection: 'row',
            justifyContent: 'flex-end',
            flexWrap: 'wrap',
            gap: spacing.sm,
            padding: spacing.lg,
            backgroundColor: colors.background,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
    });
