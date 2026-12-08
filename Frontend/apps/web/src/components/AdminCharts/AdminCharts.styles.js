/**
 * Documento: estilos de los gráficos del panel de administración.
 * Tarjetas de superficie con encabezado, gráfico y resumen accesible.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow, typography }) =>
    StyleSheet.create({
        card: {
            gap: spacing.sm,
            padding: spacing.lg,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        heading: {
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        headingText: {
            flexShrink: 1,
            gap: spacing.xs,
        },
        title: {
            fontSize: typography.subtitle.fontSize,
            fontWeight: typography.subtitle.fontWeight,
            color: colors.text,
        },
        chart: {
            width: '100%',
            height: 260,
        },
    });
