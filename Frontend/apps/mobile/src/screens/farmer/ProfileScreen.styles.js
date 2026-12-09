/**
 * Documento: estilos de la pantalla de perfil del agricultor.
 * Encabezado centrado, tarjetas de datos y acciones al pie del contenido.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        body: {
            flex: 1,
        },
        content: {
            gap: spacing.md,
            padding: spacing.lg,
            paddingBottom: spacing.xxl,
        },
        header: {
            alignItems: 'center',
            gap: spacing.sm,
            paddingVertical: spacing.lg,
        },
        card: {
            gap: spacing.xs,
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.borderSoft,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
    });
