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
export {
    createCropSchema,
    cropListSchema,
    cropSchema,
    cropStatusSchema,
    cropTypeListSchema,
    cropTypeSchema,
    updateCropSchema,
} from './crops/schemas/cropSchemas.js';
export {
    createCrop,
    deleteCrop,
    listCrops,
    listCropTypes,
    updateCrop,
} from './crops/api/cropsApi.js';
export {
    useCropTypes,
    useCrops,
    useCreateCrop,
    useDeleteCrop,
    useUpdateCrop,
} from './crops/hooks/useCrops.js';
export { cropKeys } from './crops/hooks/queryKeys.js';
export {
    CROP_STATUS_LABELS,
    formatCoordinates,
    formatCropDate,
    formatPlantingDateInput,
    getCropSubtitle,
    getCropType,
    getCropTypeName,
    isFuturePlantingDate,
    parsePlantingDate,
    updatePlantingDateInput,
} from './crops/utils/cropUtils.js';
export {
    createConsultationSchema,
    diagnosisListItemSchema,
    diagnosisListSchema,
    diagnosisRecordSchema,
    diagnosisRequestSchema,
    diagnosisSchema as diagnosisResultSchema,
    diagnosisTreatmentSchema,
    predictionSchema,
    topKEntrySchema,
} from './diagnosis/schemas/diagnosisSchemas.js';
export {
    analyzeDiagnosis,
    createConsultation,
    createDiagnosis,
    getDiagnosis,
    listDiagnoses,
    predictImage,
} from './diagnosis/api/diagnosisApi.js';
export {
    useAnalyzeDiagnosis,
    useCreateConsultation,
    useCreateDiagnosis,
    useDiagnoses,
    useDiagnosis,
    usePredictImage,
} from './diagnosis/hooks/useDiagnosis.js';
export {
    diagnosisImageUrl,
    diagnosisPercent,
    formatDiagnosisDate,
} from './diagnosis/utils/diagnosisUtils.js';
export { DiagnosisResult } from './diagnosis/components/DiagnosisResult.jsx';
// Consultas del agrónomo (bandeja, detalle, historial y conversación).
export {
    CONSULTATION_STATUS,
    byOldest,
    byUrgency,
    confidenceLevel,
    confidencePercent,
    consultationDetailSchema,
    consultationListItemSchema,
    consultationListItemsSchema,
    consultationMessageSchema,
    consultationStatusSchema,
    cropDetailSchema,
    cropRefSchema,
    diagnosisSchema as consultationDiagnosisSchema,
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
    useConsultationDetail,
    useConsultationMessages,
    useConsultations,
    useCrop,
    usePest,
    usePests,
    useSendMessage,
    useUpdateConsultation,
} from './consultations/index.js';
// Perfil del agrónomo autenticado (especialidad, licencia y disponibilidad).
export * from './agronomists/index.js';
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
