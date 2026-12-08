/**
 * Documento: claves de caché del feature de consultas.
 * Una sola familia (`consultations`) para invalidar bandeja, detalle y
 * conversación con una sola llamada tras responder o resolver.
 */
export const consultationKeys = {
    all: ['consultations'],
    list: ['consultations', 'list'],
    detail: (id) => ['consultations', 'detail', id],
    messages: (id) => ['consultations', 'messages', id],
    pests: (cropTypeCode) => ['pests', cropTypeCode ?? 'all'],
};
