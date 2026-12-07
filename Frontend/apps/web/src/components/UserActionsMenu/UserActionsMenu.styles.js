/**
 * Documento: estilos del menú de acciones de usuario.
 * Fondo transparente que cierra al pulsar fuera y tarjeta flotante con dos
 * acciones separadas visualmente por su color semántico.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, typography }) =>
    StyleSheet.create({
        backdrop: {
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
        },
        overlay: {
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            zIndex: 1000,
        },
        card: {
            position: 'fixed',
            width: 268,
            paddingVertical: spacing.xs,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        item: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.md,
        },
        pressed: {
            opacity: 0.85,
        },
        itemLabel: {
            fontSize: typography.body.fontSize,
            color: colors.text,
        },
        dangerLabel: {
            color: colors.danger,
        },
        primaryLabel: {
            color: colors.primary,
        },
    });
