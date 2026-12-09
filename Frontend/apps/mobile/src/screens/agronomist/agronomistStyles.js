/**
 * Documento: estilos compartidos del panel del agrónomo (móvil).
 * Una columna con secciones tipo tarjeta, tarjetas de consulta y burbujas de
 * conversación, siguiendo los tokens del tema.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        body: {
            flex: 1,
        },
        flex: {
            flex: 1,
        },
        content: {
            gap: spacing.md,
            padding: spacing.md,
            paddingBottom: spacing.xxl,
        },
        headerRow: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        headerText: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        sorts: {
            flexDirection: 'row',
            gap: spacing.xs,
        },
        sortChip: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        sortChipActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        card: {
            flexDirection: 'row',
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        image: {
            width: 88,
            height: 88,
            borderRadius: radius.md,
            backgroundColor: colors.track,
        },
        cardBody: {
            flex: 1,
            gap: 2,
        },
        badgeRow: {
            flexDirection: 'row',
            marginTop: spacing.xs / 2,
        },
        section: {
            gap: spacing.sm,
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        imageLarge: {
            width: '100%',
            height: 220,
            borderRadius: radius.card,
            backgroundColor: colors.track,
        },
        treatment: {
            gap: 2,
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
            minWidth: 130,
            gap: 2,
        },
        message: {
            gap: 2,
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
        chip: {
            paddingVertical: spacing.xs / 2,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
        },
        chipActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        chipRow: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.xs,
        },
        textarea: {
            minHeight: 120,
            padding: spacing.md,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            color: colors.text,
            fontFamily: typography.fontFamily?.primary,
            fontSize: typography.body.fontSize,
            lineHeight: typography.body.fontSize * typography.body.lineHeight,
            textAlignVertical: 'top',
        },
        footer: {
            gap: spacing.sm,
            padding: spacing.md,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.surface,
        },
        feedbackError: {
            padding: spacing.sm,
            borderRadius: radius.md,
            backgroundColor: colors.dangerSoft,
        },
        feedbackSuccess: {
            padding: spacing.sm,
            borderRadius: radius.md,
            backgroundColor: colors.successSoft,
        },
        actions: {
            gap: spacing.sm,
            marginTop: spacing.xs,
        },
        availabilityRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
        },
    });
