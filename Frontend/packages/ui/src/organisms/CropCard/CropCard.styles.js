/**
 * Documento: estilos del organismo CropCard.
 * Fondo en capas con tokens del tema; el texto y la ilustración viven por
 * encima de las capas.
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
        content: {
            zIndex: 1,
        },
        head: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: spacing.sm,
        },
        headText: {
            flex: 1,
            gap: spacing.xs,
        },
        typeChip: {
            alignSelf: 'flex-start',
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xs / 2,
            borderRadius: radius.badge,
            borderWidth: 1,
            borderColor: colors.textOnPrimary,
            opacity: 0.9,
        },
        artwork: {
            width: spacing.xxl * 1.5,
            height: spacing.xxl * 1.5,
            borderRadius: radius.card,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(255,255,255,0.12)',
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
