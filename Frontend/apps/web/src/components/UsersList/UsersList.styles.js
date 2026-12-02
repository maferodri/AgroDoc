/**
 * Documento: estilos del organismo UsersList.
 * Define la tabla, sus columnas proporcionales, filas y pie de paginación.
 */
import { StyleSheet } from 'react-native';

/** Reparto proporcional de las columnas de la tabla. */
const COLUMNS = {
    name: { flex: 2.1 },
    email: { flex: 2.1 },
    role: { flex: 1.1 },
    status: { flex: 1.1 },
    date: { flex: 1 },
    actions: { flex: 0.6, alignItems: 'flex-end' },
};

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        scroll: {
            width: '100%',
        },
        container: {
            width: '100%',
            minWidth: 960,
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
        name: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            flex: COLUMNS.name.flex,
        },
        userName: {
            flexShrink: 1,
            fontSize: typography.body.fontSize,
        },
        userEmail: {
            fontSize: typography.body.fontSize,
            color: colors.text,
        },
        dateText: {
            fontSize: typography.body.fontSize,
            color: colors.text,
        },
        emptyRow: {
            paddingVertical: spacing.xl,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        footer: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: spacing.md,
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.border,
        },
        footerText: {
            fontSize: typography.body.fontSize,
            color: colors.text,
        },
    });
