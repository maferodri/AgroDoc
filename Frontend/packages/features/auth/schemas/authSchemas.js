/**
 * Documento: esquemas de validación del feature auth.
 * Reflejan los contratos de `openapi-agrodoc.yaml` (sección AUTH) y se usan
 * tanto en formularios como al validar las respuestas del backend.
 */
import { z } from 'zod';
import {
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    getPasswordChecks,
} from '@agrodoc/utils';

/** Roles válidos del sistema; el administrador solo existe en la app web. */
export const USER_ROLES = ['farmer', 'agronomist', 'admin'];

/** Roles que un usuario puede elegir al registrarse desde la app. */
export const REGISTER_ROLES = ['farmer', 'agronomist'];

/** Planes de suscripción que expone `User.plan` en el contrato. */
export const USER_PLANS = ['basic', 'premium'];

export const roleSchema = z.enum(USER_ROLES);
export const registerRoleSchema = z.enum(REGISTER_ROLES);
export const userPlanSchema = z.enum(USER_PLANS);

/** Mensaje por cada requisito incumplido de la política de contraseñas. */
const PASSWORD_ERRORS = {
    length: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    uppercase: 'La contraseña debe incluir al menos una letra mayúscula.',
    lowercase: 'La contraseña debe incluir al menos una letra minúscula.',
    number: 'La contraseña debe incluir al menos un número.',
    symbol: 'La contraseña debe incluir al menos un símbolo (por ejemplo: ! @ # $ % _).',
};

/**
 * Primer requisito incumplido de la política de contraseñas o `null`.
 * Replica `validators.password_policy_errors` del backend para que el usuario
 * vea el error antes de enviar el formulario.
 *
 * @param {string} password Contraseña a validar.
 * @returns {string|null} Mensaje de error o `null` si cumple.
 */
export function passwordPolicyError(password) {
    if (password.length > PASSWORD_MAX_LENGTH) {
        return 'La contraseña es demasiado larga.';
    }

    const unmet = getPasswordChecks(password).find((check) => !check.met);
    return unmet ? PASSWORD_ERRORS[unmet.key] : null;
}

/** Contraseña que cumple la política del backend. */
const passwordSchema = z.string().superRefine((value, ctx) => {
    const message = passwordPolicyError(value);
    if (message) {
        ctx.addIssue({ code: 'custom', message });
    }
});

/** Usuario autenticado tal como lo devuelve `/users/me` y `AuthResponse`. */
export const userSchema = z.object({
    id: z.uuid(),
    email: z.email(),
    full_name: z.string().min(1),
    role: roleSchema,
    // Las sesiones guardadas antes de que el contrato expusiera `plan` se
    // hidratan con el plan por defecto.
    plan: userPlanSchema.default('basic'),
    is_active: z.boolean(),
    // El backend puede devolver la fecha sin zona horaria; no se restringe el formato.
    created_at: z.string().min(1),
});

/** Perfil profesional del agrónomo (los campos libres pueden venir nulos). */
export const agronomistProfileSchema = z.object({
    user_id: z.uuid(),
    specialty: z.string().nullable().optional(),
    license_number: z.string().nullable().optional(),
    is_available: z.boolean(),
});

/** Agrónomo con su perfil, usado en `/agronomists`. */
export const agronomistUserSchema = userSchema.extend({
    profile: agronomistProfileSchema.nullable().optional(),
});

export const agronomistListSchema = z.array(agronomistUserSchema);

/** Token de Expo Push que el móvil registra para notificaciones (contrato `RegisterDeviceTokenRequest`). */
export const registerDeviceTokenSchema = z.object({
    token: z.string().min(1).max(255),
    platform: z.enum(['ios', 'android']),
});

/** Datos del formulario de inicio de sesión (HU1.1). */
export const loginRequestSchema = z.object({
    email: z.email('Ingresa un correo válido.'),
    password: z.string().min(1, 'Ingresa tu contraseña.'),
});

/** Datos del formulario de registro (HU1.2). */
export const registerRequestSchema = z.object({
    email: z.email('Ingresa un correo válido.'),
    password: passwordSchema,
    full_name: z.string().trim().min(1, 'Ingresa tu nombre completo.'),
});

/**
 * Formulario completo de registro: agrega la confirmación de contraseña.
 * La validación cruzada vive en el esquema para que web y móvil compartan
 * exactamente el mismo mensaje de error.
 */
export const registerFormSchema = registerRequestSchema
    .extend({
        confirm_password: z
            .string()
            .min(1, 'Confirma tu contraseña.'),
    })
    .refine((data) => data.password === data.confirm_password, {
        path: ['confirm_password'],
        message: 'Las contraseñas no coinciden.',
    });

/** Cuerpo del formulario de recuperación de contraseña. */
export const recoverPasswordSchema = z.object({
    email: z.email('Ingresa un correo válido.'),
});

/** Cuerpo de `/auth/password-reset/verify`: valida el código enviado por correo. */
export const passwordResetVerifySchema = z.object({
    email: z.email('Ingresa un correo válido.'),
    code: z
        .string()
        .trim()
        .min(1, 'Ingresa el código de recuperación.')
        .max(64),
});

/** Cuerpo de `/auth/password-reset/confirm`: define la nueva contraseña. */
export const passwordResetConfirmSchema = z.object({
    reset_token: z.string().min(1).max(512),
    new_password: passwordSchema,
});

/**
 * Formulario del paso 2: código del correo y nueva contraseña.
 * El código se exige con 6 dígitos porque es el tamaño que emite el backend.
 */
export const passwordResetConfirmFormSchema = z
    .object({
        code: z
            .string()
            .trim()
            .regex(/^\d{6}$/, 'Ingresa el código de 6 dígitos.'),
        new_password: passwordSchema,
        confirm_password: z.string().min(1, 'Confirma tu contraseña.'),
    })
    .refine((data) => data.new_password === data.confirm_password, {
        path: ['confirm_password'],
        message: 'Las contraseñas no coinciden.',
    });

/** Respuesta de `/auth/password-reset/verify`. */
export const passwordResetVerifyResponseSchema = z.object({
    reset_token: z.string().min(1),
    expires_in: z.number().int().positive(),
});

/** Respuesta genérica `MessageResponse` del contrato. */
export const messageResponseSchema = z.object({
    message: z.string(),
});


/** Cuerpo de `/auth/refresh` y `/auth/logout`. */
export const refreshTokenSchema = z.object({
    refresh_token: z.string().min(1),
});

/** Respuesta de login, registro y refresh. */
export const authResponseSchema = z.object({
    access_token: z.string().min(1),
    refresh_token: z.string().min(1),
    token_type: z.string().default('Bearer'),
    user: userSchema,
});

/** Sesión persistida localmente para restaurar el usuario al recargar. */
export const storedSessionSchema = authResponseSchema.pick({
    access_token: true,
    refresh_token: true,
    user: true,
});

/** Error estándar del contrato (`ErrorResponse`). */
export const errorResponseSchema = z.object({
    error: z.string(),
    message: z.string(),
});

/**
 * Traduce los issues de Zod a un objeto `{ campo: mensaje }` para pintar
 * errores por campo en los formularios de la app.
 *
 * @param {import('zod').ZodError} error Error lanzado por `safeParse`/`parse`.
 * @returns {Record<string, string>} Primer mensaje de error por campo.
 */
export function getFieldErrors(error) {
    const fieldErrors = {};

    for (const issue of error?.issues ?? []) {
        const field = issue.path?.[0];
        if (field && !fieldErrors[field]) {
            fieldErrors[field] = issue.message;
        }
    }

    return fieldErrors;
}
