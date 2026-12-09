/**
 * Documento: estilos de la pantalla de detalle del diagnóstico móvil.
 * Fondo neutro con el detalle desplazable bajo el encabezado.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.md,
            padding: spacing.lg,
        },
    });
