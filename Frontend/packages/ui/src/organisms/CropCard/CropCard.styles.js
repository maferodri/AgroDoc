/**
 * Documento: estilos del organismo CropCard.
 * Fondo en capas con tokens del tema; el texto vive por encima de las capas.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        container: {
            position: 'relative',
            overflow: 'hidden',
            minHeight: spacing.xxl * 3 + spacing.sm,
            padding: spacing.md,
            borderRadius: radius.card,
            backgroundColor: colors.special,
        },
        decor: {
            ...StyleSheet.absoluteFillObject,
        },
        halo: {
            position: 'absolute',
            top: -(spacing.xxl * 3),
            left: -(spacing.xxl),
            width: spacing.xxl * 6,
            height: spacing.xxl * 6,
            borderRadius: spacing.xxl * 3,
            backgroundColor: colors.textOnPrimary,
            opacity: 0.07,
        },
        blob: {
            position: 'absolute',
            right: -(spacing.xxl * 2),
            bottom: -(spacing.xxl * 3),
            width: spacing.xxl * 8,
            height: spacing.xxl * 6,
            borderRadius: spacing.xxl * 4,
            backgroundColor: colors.primary,
            opacity: 0.75,
        },
        accent: {
            position: 'absolute',
            top: -(spacing.xxl),
            right: spacing.xl,
            width: spacing.xxl * 4,
            height: spacing.xxl * 4,
            borderRadius: spacing.xxl * 2,
            backgroundColor: colors.secondary,
            opacity: 0.18,
        },
        leafBack: {
            position: 'absolute',
            right: -(spacing.lg),
            bottom: -(spacing.xxl),
            opacity: 0.06,
        },
        leafFront: {
            position: 'absolute',
            top: spacing.lg,
            right: spacing.xxl * 2,
            opacity: 0.05,
            transform: [{ rotate: '-18deg' }],
        },
        content: {
            zIndex: 1,
            gap: spacing.xs,
        },
        subtitle: {
            opacity: 0.85,
        },
        divider: {
            width: '100%',
            height: 1,
            marginTop: spacing.md,
            backgroundColor: colors.textOnPrimary,
            opacity: 0.35,
        },
    });
