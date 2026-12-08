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
} from './admin/api/adminApi.js';
export {
    adminKeys,
    useAdminUsers,
    useSetUserActive,
    useSetUserRole,
} from './admin/hooks/useAdminUsers.js';
export {
    cropListSchema,
    cropSchema,
    cropStatusSchema,
} from './crops/schemas/cropSchemas.js';
export { listCrops } from './crops/api/cropsApi.js';
export { useCrops } from './crops/hooks/useCrops.js';
export { cropKeys } from './crops/hooks/queryKeys.js';
export {
    CROP_STATUS_LABELS,
    getCropSubtitle,
} from './crops/utils/cropUtils.js';
export {
    consultationListSchema,
    consultationSchema,
    createConsultationSchema,
    diagnosisRequestSchema,
    diagnosisSchema,
    predictionSchema,
} from './diagnosis/schemas/diagnosisSchemas.js';
export {
    analyzeDiagnosis,
    createConsultation,
    listConsultations,
    predictImage,
} from './diagnosis/api/diagnosisApi.js';
export {
    useAnalyzeDiagnosis,
    useConsultations,
    useCreateConsultation,
    usePredictImage,
} from './diagnosis/hooks/useDiagnosis.js';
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
