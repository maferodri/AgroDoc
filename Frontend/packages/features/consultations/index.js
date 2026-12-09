/**
 * Documento: punto de entrada del feature de consultas.
 * Agrupa esquemas, servicios, hooks y utilidades del lado del agrónomo.
 */
export {
    consultationDetailSchema,
    consultationListItemSchema,
    consultationListItemsSchema,
    consultationListSchema,
    consultationMessageListSchema,
    consultationMessageSchema,
    consultationSchema,
    consultationStatusSchema,
    cropDetailSchema,
    cropRefSchema,
    diagnosisSchema,
    imageSource,
    pestDetailSchema,
    pestListSchema,
    pestSchema,
    sendMessageSchema,
    treatmentSchema,
    updateConsultationSchema,
} from './schemas/consultationSchemas.js';
export {
    getConsultation,
    getCrop,
    getPest,
    listConsultationMessages,
    listConsultations,
    listPests,
    sendConsultationMessage,
    updateConsultation,
} from './api/consultationsApi.js';
export {
    useConsultationDetail,
    useConsultationMessages,
    useConsultations,
    useCrop,
    usePest,
    usePests,
    useSendMessage,
    useUpdateConsultation,
} from './hooks/useConsultations.js';
export {
    CONSULTATION_STATUS,
    byOldest,
    byUrgency,
    confidenceLevel,
    confidencePercent,
    humanizeLabel,
    pendingConsultations,
} from './utils/consultationUtils.js';
