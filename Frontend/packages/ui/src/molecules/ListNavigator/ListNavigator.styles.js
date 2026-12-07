/**
 * Documento: estilos de la molécula ListNavigator.
 * Agrupa los botones de paginación en una fila con separación uniforme.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        container: {
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: spacing.xs,
        },
    });
