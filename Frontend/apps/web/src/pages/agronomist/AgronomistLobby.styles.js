/**
 * Documento: estilos de la pantalla del agrónomo (bandeja, detalle e historial).
 * Encabezado con pestañas y un cuerpo que alterna entre lista y detalle.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            minHeight: '100vh',
            backgroundColor: colors.background,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            flexWrap: 'wrap',
            paddingVertical: spacing.md,
            paddingHorizontal: spacing.lg,
            borderBottomWidth: 1,
            borderBottomColor: colors.border,
            backgroundColor: colors.surface,
        },
        headerText: {
            gap: spacing.xs / 2,
        },
        body: {
            flex: 1,
        },
        toolbar: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            flexWrap: 'wrap',
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
        },
        tabs: {
            flexDirection: 'row',
            gap: spacing.xs,
        },
        tab: {
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.md,
            borderRadius: radius.full,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        tabActive: {
            backgroundColor: colors.primary,
            borderColor: colors.primary,
        },
        backLink: {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
        },
        historySection: {
            padding: spacing.lg,
            gap: spacing.md,
        },
        profileSection: {
            padding: spacing.lg,
            gap: spacing.md,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
        },
    });
