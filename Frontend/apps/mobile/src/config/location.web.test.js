/**
 * Documento: pruebas de la ubicación en el navegador.
 * Cubren contexto seguro, permiso denegado y respuesta correcta.
 */
import { getCurrentCoordinates } from './location.web';

/** Fija el contexto seguro del navegador simulado. */
const setSecureContext = (value) =>
    Object.defineProperty(globalThis, 'isSecureContext', {
        value,
        configurable: true,
    });

/** Sustituye `navigator.geolocation` por un doble controlable. */
const mockGeolocation = (getCurrentPosition) => {
    globalThis.navigator.geolocation = { getCurrentPosition };
};

describe('getCurrentCoordinates (web)', () => {
    it('explica que el navegador exige localhost o HTTPS', async () => {
        setSecureContext(false);

        await expect(getCurrentCoordinates()).rejects.toThrow(
            'localhost o HTTPS'
        );
    });

    it('traduce el permiso denegado', async () => {
        setSecureContext(true);
        mockGeolocation((success, error) => error({ code: 1 }));

        await expect(getCurrentCoordinates()).rejects.toThrow(
            'Permiso de ubicación denegado'
        );
    });

    it('devuelve las coordenadas actuales', async () => {
        setSecureContext(true);
        mockGeolocation((success) =>
            success({ coords: { latitude: 14.0833, longitude: -86.5833 } })
        );

        await expect(getCurrentCoordinates()).resolves.toEqual({
            latitude: 14.0833,
            longitude: -86.5833,
        });
    });
});
