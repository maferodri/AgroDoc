/**
 * Documento: estilos del historial de consultas.
 * Tabla de cuatro columnas proporcionales con encabezado fijo.
 */
import { StyleSheet } from 'react-native';

const COLUMNS = {
    date: { flex: 1.2 },
    crop: { flex: 2 },
    diagnosis: { flex: 2.4 },
    status: { flex: 1.2 },
};

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        scroll: {
            width: '100%',
        },
        scrollContent: {
            flexGrow: 1,
        },
        container: {
            width: '100%',
            minWidth: 720,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            overflow: 'hidden',
        },
        headerRow: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            backgroundColor: colors.background,
        },
        headerLabel: {
            fontSize: typography.caption.fontSize,
            fontWeight: typography.fontWeight.medium,
            letterSpacing: 0.5,
            color: colors.notselected,
        },
        row: {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        cell: {
            paddingRight: spacing.sm,
        },
        ...COLUMNS,
        cellText: {
            fontSize: typography.body.fontSize,
            color: colors.text,
        },
        link: {
            fontSize: typography.body.fontSize,
            fontWeight: typography.fontWeight.medium,
            color: colors.primary,
            textDecorationLine: 'underline',
        },
        emptyRow: {
            paddingVertical: spacing.xl,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
    });
