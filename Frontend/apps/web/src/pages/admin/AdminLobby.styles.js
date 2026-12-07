/**
 * Documento: estilos del panel de administración.
 * Define la barra lateral, el encabezado y el ancho de la tabla de usuarios.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            flexDirection: 'row',
            minHeight: '100vh',
            backgroundColor: colors.background,
        },
        sidebar: {
            width: 320,
            borderRightWidth: 1,
            borderRightColor: colors.border,
        },
        main: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            width: '100%',
            maxWidth: 1120,
            alignSelf: 'center',
            padding: spacing.lg,
            gap: spacing.lg,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.md,
            flexWrap: 'wrap',
        },
        headerText: {
            gap: spacing.xs,
        },
        section: {
            gap: spacing.md,
        },
    });
