/**
 * Documento: estilos del alta de cultivo web.
 * Dos columnas (formulario y ubicación) y el botón de guardado.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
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
    });
