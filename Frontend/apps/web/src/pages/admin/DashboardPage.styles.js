/**
 * Documento: estilos del dashboard del administrador.
 * Encabezado, tarjetas de KPI y rejilla de gráficos.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, typography }) =>
    StyleSheet.create({
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: spacing.md,
        },
        intro: {
            flexShrink: 1,
            gap: spacing.xs,
        },
        // El botón de exportación es una acción secundaria: compacto y en negrita.
        exportButton: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
        },
        exportLabel: {
            fontSize: typography.caption.fontSize,
            fontWeight: typography.fontWeight.bold,
        },
        kpis: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: spacing.md,
        },
        kpiCard: {
            flex: 1,
            minWidth: 200,
            gap: spacing.xs,
            padding: spacing.lg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        kpiLabel: {
            fontSize: typography.caption.fontSize,
            fontWeight: typography.fontWeight.bold,
            letterSpacing: 0.5,
            color: colors.notselected,
        },
        kpiValue: {
            fontSize: typography.title.fontSize,
            fontWeight: typography.title.fontWeight,
            color: colors.text,
        },
        charts: {
            gap: spacing.lg,
        },
    });
