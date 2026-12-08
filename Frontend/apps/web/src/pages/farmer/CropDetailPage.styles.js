/**
 * Documento: estilos del detalle de cultivo web.
 * Columna principal (ubicación, estado y datos) y barra lateral de acciones.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        grid: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            gap: spacing.lg,
        },
        main: {
            flexGrow: 2,
            flexBasis: 560,
            gap: spacing.lg,
        },
        aside: {
            flexGrow: 1,
            flexBasis: 300,
            gap: spacing.lg,
        },
        card: {
            gap: spacing.md,
            padding: spacing.lg,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.card,
        },
        map: {
            height: 260,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.card,
        },
        coordinates: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.md,
            backgroundColor: colors.surface,
            borderRadius: radius.full,
            boxShadow: `${shadow.sm.offsetX}px ${shadow.sm.offsetY}px ${shadow.sm.blur}px ${shadow.sm.spread}px ${shadow.sm.color}`,
        },
        statusCard: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
        },
        statusText: {
            gap: spacing.xs,
        },
        specsCard: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.lg,
            padding: spacing.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.card,
        },
        spec: {
            flexGrow: 1,
            flexBasis: 200,
            gap: spacing.xs,
        },
        empty: {
            alignItems: 'flex-start',
            gap: spacing.md,
        },
    });
