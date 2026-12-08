/**
 * Documento: estilos del diálogo de perfil de agrónomo.
 * Tarjeta central con formulario corto y pie de acciones.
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
            maxWidth: 520,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            overflow: 'hidden',
            boxShadow: `${shadow.modal.offsetX}px ${shadow.modal.offsetY}px ${shadow.modal.blur}px ${shadow.modal.spread}px ${shadow.modal.color}`,
        },
        header: {
            gap: spacing.xs,
            padding: spacing.lg,
            backgroundColor: colors.background,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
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
        body: {
            gap: spacing.md,
            padding: spacing.lg,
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
