/**
 * Documento: estilos de la barra lateral web.
 * Marca, navegación principal y acciones de cuenta.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, size }) =>
    StyleSheet.create({
        container: {
            flex: 1,
            justifyContent: 'space-between',
            gap: spacing.lg,
            padding: spacing.md,
            backgroundColor: colors.surface,
        },
        top: {
            gap: spacing.lg,
        },
        brand: {
            gap: spacing.xs,
        },
        brandRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
        },
        brandText: {
            gap: spacing.xs / 2,
        },
        logo: {
            width: size.avatarSm,
            height: size.avatarSm,
        },
        nav: {
            flex: 1,
            gap: spacing.xs / 2,
        },
        footer: {
            gap: spacing.xs / 2,
        },
    });
