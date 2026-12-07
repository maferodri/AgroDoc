/**
 * Documento: estilos del bloqueo del panel admin en móvil.
 * Contenido centrado: logotipo, mensaje de bienvenida y acción de regreso.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing }) =>
    StyleSheet.create({
        container: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xl,
            padding: spacing.lg,
            backgroundColor: colors.background,
        },
        logo: {
            width: spacing.xxl * 2,
            height: spacing.xxl * 2,
        },
        copy: {
            alignItems: 'center',
            gap: spacing.sm,
        },
        actions: {
            alignSelf: 'stretch',
            flexDirection: 'row',
            justifyContent: 'center',
        },
    });
