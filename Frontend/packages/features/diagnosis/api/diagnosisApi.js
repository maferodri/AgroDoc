/**
 * Documento: servicios del feature de diagnóstico.
 * Envían la foto al backend, validan el resultado y crean la consulta que el
 * agricultor escala a un agrónomo. La bandeja vive en `consultations`.
 */
import { request } from '@agrodoc/api';
import {
    consultationSchema,
    createConsultationSchema,
    diagnosisListSchema,
    diagnosisRecordSchema,
    diagnosisRequestSchema,
    diagnosisSchema,
    predictionSchema,
} from '../schemas/diagnosisSchemas.js';

/**
 * Clasifica una foto con el modelo ONNX (`POST /detection/predict`).
 * No persiste nada: solo devuelve la predicción y su confianza (0–1).
 *
 * @param {{ file: Blob }} input Archivo a analizar. En móvil debe ser un `File`
 *   de `expo-file-system`: `expo/fetch` no acepta la forma `{ uri }` de RN.
 * @param {{ signal?: AbortSignal }} [options] Cancelación.
 * @returns {Promise<object>} Predicción validada.
 */
export async function predictImage({ file }, { signal } = {}) {
    const form = new FormData();
    form.append('file', file);

    const response = await request('/detection/predict', {
        method: 'POST',
        body: form,
        signal,
    });

    return predictionSchema.parse(response);
}

/**
 * Analiza una foto de cultivo.
 *
 * @param {{ image: string, cropId?: string }} input Referencia de la foto.
 * @param {{ signal?: AbortSignal }} [options] Cancelación.
 * @returns {Promise<object>} Diagnóstico validado.
 */
export async function analyzeDiagnosis({ image, cropId }, { signal } = {}) {
    const body = diagnosisRequestSchema.parse({
        image,
        crop_id: cropId,
    });
    const response = await request('/diagnosis', {
        method: 'POST',
        body,
        signal,
    });

    return diagnosisSchema.parse(response);
}

/**
 * Crea una consulta a partir de un diagnóstico de confianza baja.
 *
 * @param {{ diagnosisId: string, message?: string }} input Datos de la consulta.
 * @param {{ accessToken: string }} [options] Sesión del agricultor.
 * @returns {Promise<object>} Consulta creada.
 */
export async function createConsultation(
    { diagnosisId, message },
    { accessToken } = {}
) {
    const body = createConsultationSchema.parse({
        diagnosis_id: diagnosisId,
        mensaje: message,
    });
    const response = await request('/consultations', {
        method: 'POST',
        body,
        token: accessToken,
    });

    return consultationSchema.parse(response);
}

/**
 * Guarda un diagnóstico real (`POST /diagnoses`).
 *
 * Envía la foto como `multipart/form-data` con el cultivo elegido. A diferencia
 * de `/detection/predict`, el backend persiste el resultado y, si la confianza
 * es baja, escala el caso a un agrónomo automáticamente.
 *
 * @param {{ cropId: string, image: Blob|File }} input Cultivo e imagen.
 * @param {{ accessToken: string, signal?: AbortSignal }} options Sesión.
 * @returns {Promise<object>} Diagnóstico guardado y validado.
 */
export async function createDiagnosis(
    { cropId, image },
    { accessToken, signal } = {}
) {
    const form = new FormData();
    form.append('crop_id', cropId);
    // El nombre evita que el backend lea la parte como texto y no como archivo.
    form.append('image', image, image?.name || 'diagnosis.jpg');

    const response = await request('/diagnoses', {
        method: 'POST',
        body: form,
        token: accessToken,
        signal,
    });

    return diagnosisRecordSchema.parse(response);
}

/**
 * Lista los diagnósticos del agricultor (`GET /diagnoses`).
 *
 * @param {{ cropId?: string, accessToken: string, signal?: AbortSignal }} options
 *   Filtro opcional por cultivo y sesión.
 * @returns {Promise<object[]>} Diagnósticos validados.
 */
export async function listDiagnoses({ cropId, accessToken, signal } = {}) {
    const query = cropId ? `?crop_id=${encodeURIComponent(cropId)}` : '';
    const response = await request(`/diagnoses${query}`, {
        token: accessToken,
        signal,
    });

    return diagnosisListSchema.parse(response);
}

/**
 * Detalle de un diagnóstico (`GET /diagnoses/{id}`), con sus tratamientos.
 *
 * @param {{ id: string, accessToken: string, signal?: AbortSignal }} options
 *   Identificador y sesión.
 * @returns {Promise<object>} Diagnóstico validado.
 */
export async function getDiagnosis({ id, accessToken, signal } = {}) {
    const response = await request(`/diagnoses/${encodeURIComponent(id)}`, {
        token: accessToken,
        signal,
    });

    return diagnosisRecordSchema.parse(response);
}
