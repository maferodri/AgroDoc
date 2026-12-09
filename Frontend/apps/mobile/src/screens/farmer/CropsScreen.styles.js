/**
 * Documento: estilos de la pantalla de cultivos móvil.
 * Lista con tarjetas, aviso de fin de lista y alta flotante.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, size, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.sm,
            padding: spacing.lg,
            paddingBottom: spacing.xxl * 2,
        },
        notice: {
            marginTop: spacing.xs,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.earthSoft,
        },
        pressed: {
            opacity: 0.85,
        },
        fab: {
            position: 'absolute',
            right: spacing.lg,
            bottom: spacing.xxl * 2,
            zIndex: 1,
            width: size.avatarLg,
            height: size.avatarLg,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.primary,
            boxShadow: `${shadow.raised.offsetX}px ${shadow.raised.offsetY}px ${shadow.raised.blur}px ${shadow.raised.spread}px ${shadow.raised.color}`,
        },
    });
