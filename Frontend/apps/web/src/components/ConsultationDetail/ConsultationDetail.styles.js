/**
 * Documento: estilos del panel de detalle de consulta.
 * Columna centrada con ancho máximo para que el detalle a pantalla completa no
 * quede estirado; la conversación y la respuesta van al final.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, typography }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            width: '100%',
            maxWidth: 960,
            alignSelf: 'center',
            padding: spacing.md,
            gap: spacing.md,
        },
        toolbar: {
            flexDirection: 'row',
        },
        header: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.md,
        },
        headerText: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        headerSide: {
            alignItems: 'flex-end',
            gap: spacing.xs / 2,
        },
        imageBlock: {
            gap: spacing.md,
        },
        image: {
            width: '100%',
            height: 240,
            borderRadius: radius.card,
            backgroundColor: colors.track,
        },
        section: {
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        treatment: {
            gap: spacing.xs / 2,
            padding: spacing.sm,
            borderRadius: radius.md,
            backgroundColor: colors.background,
        },
        treatmentHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        dataGrid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.md,
        },
        dataItem: {
            minWidth: 140,
            gap: spacing.xs / 2,
        },
        message: {
            gap: spacing.xs / 2,
            padding: spacing.sm,
            borderRadius: radius.md,
            maxWidth: '85%',
        },
        messageMine: {
            alignSelf: 'flex-end',
            backgroundColor: colors.successSoft,
        },
        messageTheirs: {
            alignSelf: 'flex-start',
            backgroundColor: colors.background,
        },
        field: {
            gap: spacing.xs / 2,
        },
        select: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            color: colors.text,
            fontFamily: typography.fontFamily?.primary,
            fontSize: typography.body?.fontSize ?? 16,
        },
        textarea: {
            minHeight: 96,
            padding: spacing.sm,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            color: colors.text,
            fontFamily: typography.fontFamily?.primary,
            fontSize: typography.body?.fontSize ?? 16,
            resize: 'vertical',
        },
        choiceRow: {
            flexDirection: 'row',
            gap: spacing.sm,
        },
        choice: {
            paddingVertical: spacing.xs / 2,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        choiceActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        actions: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
    });
