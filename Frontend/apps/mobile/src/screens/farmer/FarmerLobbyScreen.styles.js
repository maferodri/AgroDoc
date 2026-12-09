/**
 * Documento: estilos del inicio del agricultor.
 * Accesos fotográficos a cultivos e historial, resumen de diagnósticos
 * recientes y fondo claro. Solo usa tokens del tema.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.lg,
            padding: spacing.lg,
        },

        // Accesos principales con fotografía de fondo.
        heroCard: {
            minHeight: 110,
            justifyContent: 'center',
            padding: spacing.md,
            borderRadius: radius.card,
            overflow: 'hidden',
            backgroundColor: colors.special,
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
        heroContent: {
            gap: spacing.xs / 2,
            zIndex: 1,
        },

        // Resumen de diagnósticos recientes.
        summary: {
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
    });
