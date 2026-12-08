/**
 * Documento: estilos del alta de cultivo web.
 * Dos columnas (formulario y ubicación) y el diálogo de confirmación.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, size }) =>
    StyleSheet.create({
        heading: {
            gap: spacing.xs,
        },
        grid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: spacing.lg,
        },
        card: {
            flexGrow: 1,
            flexBasis: 460,
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
        },
        field: {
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
        dropdown: {
            overflow: 'hidden',
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
        },
        dropdownMessage: {
            gap: spacing.xs,
            padding: spacing.md,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            padding: spacing.md,
        },
        optionSelected: {
            backgroundColor: colors.neutralSoft,
        },
        sideColumn: {
            flexGrow: 1,
            flexBasis: 360,
            gap: spacing.lg,
        },
        map: {
            height: 260,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.md,
        },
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
