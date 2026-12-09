/**
 * Documento: estilos de la pantalla de registro web.
 * Centra la tarjeta de RegisterForm sobre el fondo fotográfico con el
 * mismo ancho de lectura que el login y la recuperación de contraseña.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        root: {
            // `flexGrow` en vez de `flex: 1`: el registro es más alto que el
            // viewport y con `flex: 1` el alto quedaba fijado, por lo que la
            // tarjeta se recortaba por arriba y por abajo sin poder desplazarse.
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
