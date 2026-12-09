/**
 * Documento: ubicación actual en el navegador (web).
 * Se usa `navigator.geolocation` directo porque la consulta de permisos de
 * expo-location no existe en todos los navegadores y lanza antes de preguntar.
 * El navegador solo la permite en localhost o HTTPS (contexto seguro).
 */

/** Mensajes por código de error de la API de geolocalización. */
const GEOLOCATION_ERRORS = {
    1: 'Permiso de ubicación denegado. Habilítalo en los permisos del sitio.',
    2: 'Activa la ubicación del dispositivo o de la computadora.',
    3: 'La ubicación tardó demasiado. Intenta de nuevo.',
};

/**
 * @returns {Promise<{latitude: number, longitude: number}>} Coordenadas actuales.
 */
export function getCurrentCoordinates() {
    if (!globalThis.isSecureContext) {
        return Promise.reject(
            new Error(
                'El navegador solo permite la ubicación en localhost o HTTPS.'
            )
        );
    }

    if (!navigator?.geolocation) {
        return Promise.reject(
            new Error('Este navegador no ofrece geolocalización.')
        );
    }

    return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
            (position) =>
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                }),
            (error) =>
                reject(
                    new Error(
                        GEOLOCATION_ERRORS[error.code] ??
                            'No se pudo obtener la ubicación. Intenta de nuevo.'
                    )
                ),
            { timeout: 15000, maximumAge: 60000 }
        );
    });
}
