/**
 * Documento: estilos del perfil del agricultor web.
 * Encabezado de la página y una tarjeta con identidad y correo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        heading: {
            gap: spacing.xs,
        },
        card: {
            maxWidth: 560,
            gap: spacing.lg,
            padding: spacing.xl,
            borderRadius: radius.lg,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
        },
        identity: {
            flex: 1,
            alignItems: 'flex-start',
            gap: spacing.xs,
        },
        field: {
            gap: spacing.xs / 2,
        },
        actions: {
            alignSelf: 'flex-start',
        },
    });
