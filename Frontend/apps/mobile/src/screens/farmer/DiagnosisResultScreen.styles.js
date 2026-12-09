/**
 * Documento: estilos del resultado del diagnóstico.
 * Foto fija, selector de cultivo y hoja inferior para elegirlo sin cortes.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.surface,
        },
        content: {
            gap: spacing.md,
            padding: spacing.lg,
            paddingBottom: spacing.lg,
        },
        heading: {
            fontSize: typography.fontSize.xl,
            fontWeight: typography.fontWeight.regular,
            lineHeight: Math.round(
                typography.fontSize.xl * typography.lineHeight.tight
            ),
        },
        photo: {
            height: 300,
            borderRadius: radius.card,
            overflow: 'hidden',
        },
        field: {
            gap: spacing.xs,
        },
        select: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        selectText: {
            flex: 1,
        },
        pressed: {
            opacity: 0.7,
        },
        backdrop: {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
        },
        sheet: {
            maxHeight: '75%',
            gap: spacing.sm,
            padding: spacing.lg,
            borderTopLeftRadius: radius.card,
            borderTopRightRadius: radius.card,
            backgroundColor: colors.surface,
        },
        sheetList: {
            maxHeight: 360,
        },
        option: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.card,
        },
        optionSelected: {
            backgroundColor: colors.background,
        },
        optionText: {
            flex: 1,
            gap: spacing.xs / 2,
        },
    });
