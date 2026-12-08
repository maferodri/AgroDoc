/**
 * Documento: selección y preparación de fotos desde el navegador.
 * Solo se usa en web. Crea un <input type="file"> temporal, redimensiona la
 * imagen a ~1600px de lado mayor y la re-codifica como JPEG antes de subirla,
 * porque `validatePhotoFile` rechaza archivos de más de 5 MB.
 */

/** Lado mayor objetivo tras el redimensionado (px). */
const MAX_SIDE = 1600;

/** Calidad JPEG de salida. */
const JPEG_QUALITY = 0.85;

/**
 * Abre el selector de archivos del navegador.
 * @returns {Promise<File|null>} Archivo elegido o `null` si se cancela.
 */
function pickImageFile() {
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.style.display = 'none';
        document.body.appendChild(input);

        const cleanup = () => input.remove();

        input.addEventListener('change', () => {
            const file = input.files?.[0] ?? null;
            cleanup();
            resolve(file);
        });

        // `cancel` es fiable en navegadores modernos; el resto resuelve null.
        input.addEventListener('cancel', () => {
            cleanup();
            resolve(null);
        });

        input.click();
    });
}

/**
 * Redimensiona una imagen a JPEG de lado mayor <= MAX_SIDE usando canvas.
 * Si el canvas no está disponible devuelve el archivo original.
 *
 * @param {File} file Imagen seleccionada.
 * @returns {Promise<Blob>} JPEG redimensionado (o el archivo si falla).
 */
async function resizeToJpeg(file) {
    if (typeof document === 'undefined') {
        return file;
    }

    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    );

    return blob ?? file;
}

/**
 * Pide una foto al usuario y la deja lista para `/detection/predict`.
 *
 * @returns {Promise<{ uri: string, blob: Blob } | null>} Foto con preview y
 *   blob PNG/JPEG; `null` si se cancela o el navegador no puede procesarla.
 */
export async function pickGalleryPhoto() {
    const file = await pickImageFile();

    if (!file) {
        return null;
    }

    try {
        const blob = await resizeToJpeg(file);

        return { uri: URL.createObjectURL(blob), blob };
    } catch {
        // Sin createImageBitmap/canvas: se usa el archivo tal cual.
        return { uri: URL.createObjectURL(file), blob: file };
    }
}
