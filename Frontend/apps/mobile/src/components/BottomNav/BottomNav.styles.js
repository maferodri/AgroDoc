/**
 * Documento: estilos de la barra inferior móvil.
 * Acción circular flotante sobre el centro.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, size, shadow }) =>
    StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            paddingVertical: spacing.sm,
            paddingHorizontal: spacing.sm,
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.borderSoft,
            position: 'relative',
            boxShadow: `${shadow.card.offsetX}px -${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        item: {
            flex: 1,
        },
        spacer: {
            flex: 1,
        },
        action: {
            position: 'absolute',
            top: -(size.avatarMd / 4),
            left: 0,
            right: 0,
            alignItems: 'center',
        },
    });
