/**
 * Documento: estilos del organismo de verificación de la foto.
 * Columna con el encabezado, la foto, las acciones y el consejo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        container: {
            flex: 1,
            gap: spacing.md,
        },
        header: {
            gap: spacing.xs,
        },
        actions: {
            flexDirection: 'row',
            gap: spacing.sm,
        },
        tip: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            padding: spacing.sm,
            borderRadius: radius.card,
            backgroundColor: colors.background,
        },
        tipContent: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        tipTitle: {
            fontWeight: typography.fontWeight.bold,
        },
    });
