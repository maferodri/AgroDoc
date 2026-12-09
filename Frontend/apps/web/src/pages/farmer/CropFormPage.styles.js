/**
 * Documento: estilos del alta de cultivo web.
 * Dos columnas (formulario y ubicación) y el botón de guardado.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        page: {
            flex: 1,
            minHeight: 0,
            width: '100%',
            maxWidth: 1180,
            alignSelf: 'center',
            gap: spacing.lg,
            padding: spacing.xl,
        },
        scroll: {
            flex: 1,
            minHeight: 0,
        },
        scrollContent: {
            gap: spacing.lg,
            paddingBottom: spacing.md,
        },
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
        sideColumn: {
            flexGrow: 1,
            flexBasis: 360,
            gap: spacing.lg,
        },
        actions: {
            paddingVertical: spacing.md,
            backgroundColor: colors.background,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
    });
