/**
 * Documento: estilos del organismo de verificación de la foto.
 * La imagen ocupa el alto disponible y el pie con acciones queda fijo abajo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        container: {
            flex: 1,
            minHeight: 0,
            gap: spacing.sm,
        },
        preview: {
            flex: 1,
            minHeight: 0,
            marginHorizontal: spacing.sm,
            marginTop: spacing.sm,
        },
        footer: {
            gap: spacing.sm,
            paddingHorizontal: spacing.md,
        },
        actions: {
            flexDirection: 'row',
            gap: spacing.sm,
        },
        gallery: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            alignSelf: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.xs,
        },
        pressed: {
            opacity: 0.85,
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
