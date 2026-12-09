/**
 * Documento: estilos de la pantalla de verificación de la foto.
 * Fondo blanco con la foto a casi todo el alto y el pie de acciones fijo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            flex: 1,
            minHeight: 0,
        },
    });
