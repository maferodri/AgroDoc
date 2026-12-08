/**
 * Documento: estilos de la barra superior web.
 * Regreso a la izquierda y cuenta a la derecha.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.xl,
            backgroundColor: colors.surface,
        },
        account: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
        },
        iconButton: {
            padding: spacing.xs,
            borderRadius: radius.full,
        },
        pressed: {
            opacity: 0.7,
        },
    });
