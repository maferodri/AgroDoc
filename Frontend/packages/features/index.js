/**
 * Documento: API pública de @agrodoc/features.
 * Reexporta la lógica de cada épica; las apps nunca importan rutas internas.
 */
export * from './auth/index.js';
export {
    adminUserListSchema,
    listUsers,
    setUserActive,
    setUserRole,
    updateAgronomistProfile,
} from './admin/api/adminApi.js';
export { getAdminMetrics } from './admin/api/adminMetricsApi.js';
export {
    adminMetricsSchema,
    consultationStatusCountSchema,
    diagnosisDaySchema,
    planCountSchema,
} from './admin/schemas/adminMetricsSchemas.js';
export {
    adminKeys,
    useAdminMetrics,
    useAdminUsers,
    useSetUserActive,
    useSetUserRole,
    useUpdateAgronomistProfile,
} from './admin/hooks/useAdminUsers.js';
export { cropResponseSchema, cropSchema } from './crops/schemas/cropSchemas.js';
export {
    createConsultationSchema,
    diagnosisRequestSchema,
    diagnosisSchema,
    predictionSchema,
} from './diagnosis/schemas/diagnosisSchemas.js';
export {
    analyzeDiagnosis,
    createConsultation,
    predictImage,
} from './diagnosis/api/diagnosisApi.js';
export {
    useAnalyzeDiagnosis,
    useCreateConsultation,
    usePredictImage,
} from './diagnosis/hooks/useDiagnosis.js';
// Consultas del agrónomo (bandeja, detalle, historial y conversación).
// Los nombres chocaban con el feature de diagnóstico; aquí manda el contrato
// real del backend (`ConsultationListItem` / `ConsultationDetail`).
export {
    confidenceLevel,
    confidencePercent,
    consultationDetailSchema,
    consultationListItemSchema,
    consultationListItemsSchema,
    consultationStatusSchema,
    cropDetailSchema,
    cropRefSchema,
    getConsultation,
    getCrop,
    getPest,
    humanizeLabel,
    imageSource,
    listConsultationMessages,
    listConsultations,
    listPests,
    pendingConsultations,
    pestDetailSchema,
    pestListSchema,
    pestSchema,
    treatmentSchema,
    updateConsultationSchema,
    byOldest,
    byUrgency,
    useConsultationDetail,
    useConsultationMessages,
    useConsultations,
    useCrop,
    usePest,
    usePests,
    useSendMessage,
    useUpdateConsultation,
} from './consultations/index.js';
export { consultationKeys } from './consultations/hooks/queryKeys.js';
export { DiagnosisResult } from './diagnosis/components/DiagnosisResult.jsx';
export {
    PAYMENT_CURRENCIES,
    PAYMENT_METHODS,
    paymentResponseSchema,
    paymentSchema,
} from './subscriptions/schemas/paymentSchemas.js';
export {
    canAccessBasicDiagnosis,
    subscriptionSchema,
} from './subscriptions/schemas/subscriptionSchemas.js';
export {
    createPayment,
    getSubscription,
} from './subscriptions/api/subscriptionApi.js';
export {
    subscriptionKeys,
    useCreatePayment,
    useSubscription,
} from './subscriptions/hooks/useSubscription.js';
