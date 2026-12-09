/**
 * Documento: estilos del diálogo de éxito del cultivo web.
 * Reutiliza los tokens del tema para el fondo, el ticket y las acciones.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, size }) =>
    StyleSheet.create({
        backdrop: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.lg,
            backgroundColor: 'rgba(7, 59, 58, 0.45)',
        },
        dialog: {
            width: '100%',
            maxWidth: 560,
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderRadius: radius.card,
            boxShadow: `${shadow.modal.offsetX}px ${shadow.modal.offsetY}px ${shadow.modal.blur}px ${shadow.modal.spread}px ${shadow.modal.color}`,
        },
        successIcon: {
            width: size.avatarLg,
            height: size.avatarLg,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            borderRadius: radius.full,
        },
        ticket: {
            alignSelf: 'stretch',
            gap: spacing.xs,
            padding: spacing.lg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
        },
        divider: {
            height: 1,
            marginVertical: spacing.xs,
            backgroundColor: colors.border,
        },
        summary: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.lg,
            marginTop: spacing.sm,
            padding: spacing.md,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.md,
        },
        summaryItem: {
            flex: 1,
            minWidth: 180,
            gap: spacing.xs,
        },
        dialogActions: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: spacing.sm,
        },
    });
