/**
 * Documento: estilos de la pantalla de recuperación de contraseña web.
 * Centra la tarjeta de los dos pasos (solicitud y restablecimiento) sobre el
 * fondo de registro.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        root: {
            // `flexGrow` en vez de `flex: 1`: el paso 2 del restablecimiento es
            // más alto que el viewport y con `flex: 1` el alto quedaba fijado,
            // por lo que la tarjeta se recortaba sin poder desplazarse.
            flexGrow: 1,
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            paddingVertical: spacing.xxl,
            paddingHorizontal: spacing.screenPadding,
        },
        background: {
            ...StyleSheet.absoluteFillObject,
        },
        content: {
            width: '100%',
            maxWidth: 480,
            // Centra la tarjeta cuando sobra espacio y se colapsa a cero cuando
            // no, para que la página pueda desplazarse desde el logotipo.
            marginVertical: 'auto',
        },
    });
