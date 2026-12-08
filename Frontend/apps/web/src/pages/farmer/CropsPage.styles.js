/**
 * Documento: estilos de la página de cultivos web.
 * Encabezado con acción de alta y una lista de tarjetas.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        heading: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.lg,
        },
        headingText: {
            flex: 1,
            minWidth: 280,
            gap: spacing.xs,
        },
        list: {
            gap: spacing.lg,
        },
        pressed: {
            opacity: 0.85,
        },
    });
