/**
 * Documento: convierte una foto capturada en una parte válida de `FormData`.
 * En web la cámara entrega un data URL o un Blob; en nativo, un archivo local.
 * El `File` de `expo-file-system` es lo recomendado para `expo/fetch`, con un
 * fallback a `Blob` si el módulo nativo no está en el build.
 */
import { Platform } from 'react-native';
import { File } from 'expo-file-system';

/**
 * @param {{ uri?: string, blob?: Blob }} photo Fuente de la imagen.
 * @returns {Promise<File|Blob>} Parte lista para `FormData`.
 */
export async function toPhotoPart(photo) {
    // En web la galería ya entrega un Blob redimensionado a JPEG.
    if (photo?.blob) {
        return photo.blob;
    }

    if (Platform.OS !== 'web' && photo?.uri) {
        try {
            return new File(photo.uri);
        } catch {
            // Fallback cuando `expo-file-system` no está en el binario actual.
        }
    }

    return (await fetch(photo.uri)).blob();
}
