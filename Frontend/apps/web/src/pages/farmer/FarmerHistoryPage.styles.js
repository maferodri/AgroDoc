/**
 * Documento: estilos del historial de diagnósticos web.
 * Encabezado de la página, lista de seguimiento y detalle; el marco (barra
 * lateral y barra superior) lo aporta `FarmerLayout`.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing, radius, colors }) =>
    StyleSheet.create({
        heading: {
            gap: spacing.xs,
        },
        pressed: {
            opacity: 0.7,
        },
        list: {
            gap: spacing.md,
        },
        card: {
            gap: spacing.sm,
            padding: spacing.lg,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
        },
        cardHeader: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.md,
        },
        flex: {
            flex: 1,
        },
        detail: {
            gap: spacing.md,
            maxWidth: 760,
        },
        image: {
            width: '100%',
            height: 360,
            borderRadius: radius.card,
        },
        section: {
            gap: spacing.sm,
        },
    });
