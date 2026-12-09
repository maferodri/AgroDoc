/**
 * Documento: ubicación actual del dispositivo (nativo).
 * Pide permiso en primer plano y devuelve solo las coordenadas que acepta
 * `POST /crops`. Los errores salen con mensaje para el usuario.
 */
import * as Location from 'expo-location';

/**
 * @returns {Promise<{latitude: number, longitude: number}>} Coordenadas actuales.
 */
export async function getCurrentCoordinates() {
    let permission;

    try {
        permission = await Location.requestForegroundPermissionsAsync();
    } catch {
        throw new Error(
            'No se pudo pedir el permiso de ubicación en este dispositivo.'
        );
    }

    if (!permission.granted) {
        throw new Error(
            'Permiso de ubicación denegado. Actívalo en los ajustes del dispositivo.'
        );
    }

    try {
        const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
        });

        return {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
        };
    } catch {
        throw new Error(
            'No se pudo obtener la ubicación. Verifica que la ubicación del dispositivo esté activa.'
        );
    }
}
