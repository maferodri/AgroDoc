/**
 * Documento: claves de caché del feature de diagnóstico.
 * Mantener las claves juntas evita invalidaciones inconsistentes.
 */
export const diagnosisKeys = {
    all: ['diagnosis'],
    list: ['diagnosis', 'list'],
    detail: (id) => ['diagnosis', 'detail', id],
};
