/**
 * Documento: estilos del resultado del diagnóstico.
 * Foto fija, selector de cultivo y hoja inferior para elegirlo sin cortes.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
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
            boxShadow: `${shadow.raised.offsetX}px ${shadow.raised.offsetY}px ${shadow.raised.blur}px ${shadow.raised.spread}px ${shadow.raised.color}`,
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
            borderColor: colors.borderSoft,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        selectText: {
            flex: 1,
        },
        pressed: {
            opacity: 0.7,
        },
        sheet: {
            maxHeight: '75%',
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
            borderRadius: radius.md,
        },
        optionSelected: {
            backgroundColor: colors.surfaceAlt,
        },
        optionText: {
            flex: 1,
            gap: spacing.xxs,
        },
    });
