/**
 * Documento: estilos del inicio del agricultor (web).
 * Accesos fotográficos a cultivos e historial, resumen de diagnósticos y
 * consejo del día. Solo usa tokens del tema.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        // Accesos principales con fotografía de fondo.
        heroRow: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.lg,
        },
        heroCard: {
            flexGrow: 1,
            flexBasis: 320,
            minHeight: 230,
            padding: spacing.lg,
            borderRadius: radius.card,
            overflow: 'hidden',
            backgroundColor: colors.special,
        },
        // Contenido por encima del velo: icono y textos agrupados al centro.
        heroContent: {
            flex: 1,
            justifyContent: 'center',
            gap: spacing.sm,
            zIndex: 1,
        },
        heroImage: {
            ...StyleSheet.absoluteFillObject,
            width: '100%',
            height: '100%',
        },
        // Velo oscuro para que el texto blanco se lea sobre la foto.
        heroShade: {
            ...StyleSheet.absoluteFillObject,
            backgroundColor: colors.special,
            opacity: 0.72,
        },
        heroBody: {
            gap: spacing.xs,
        },
        heroTitle: {
            fontFamily: typography.fontFamily.display,
            fontSize: typography.fontSize.xxl,
            fontWeight: typography.fontWeight.medium,
            lineHeight: Math.round(
                typography.fontSize.xxl * typography.lineHeight.tight
            ),
            color: colors.textOnPrimary,
        },
        heroSubtitle: {
            fontSize: typography.fontSize.base,
            color: colors.textOnPrimary,
        },
        // Flecha circular apoyada en la esquina inferior derecha.
        heroArrow: {
            position: 'absolute',
            right: spacing.lg,
            bottom: spacing.lg,
            zIndex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xs,
            borderRadius: radius.full,
            backgroundColor: colors.surface,
            opacity: 0.9,
        },
        arrowRight: {
            transform: [{ rotate: '180deg' }],
        },

        // Resumen reciente junto al consejo del día.
        summaryRow: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'stretch',
            gap: spacing.lg,
        },
        summaryColumn: {
            flexGrow: 2,
            flexBasis: 420,
            gap: spacing.md,
        },
        recentRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.md,
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        recentBody: {
            flex: 1,
            gap: 2,
        },
        pressed: {
            opacity: 0.7,
        },
        empty: {
            padding: spacing.md,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },

        // Consejo del día: tarjeta informativa sin interacción.
        tipCard: {
            flexGrow: 1,
            flexBasis: 280,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            padding: spacing.xl,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        tipIcon: {
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.sm,
            borderRadius: radius.full,
            backgroundColor: colors.infoSoft,
        },
        tipRule: {
            width: 40,
            height: 2,
            backgroundColor: colors.primary,
        },
    });
