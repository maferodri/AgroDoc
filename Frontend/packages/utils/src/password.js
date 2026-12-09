/**
 * Documento: política de contraseñas compartida.
 * Define los requisitos que valida el backend y que la UI muestra como
 * checklist en vivo, para que reglas y mensajes no se desincronicen.
 */

/** Límites de la política de contraseñas del backend. */
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Requisitos en el mismo orden en que se reporta el primer error.
 * `test` recibe la contraseña completa y devuelve si cumple el requisito.
 */
export const PASSWORD_REQUIREMENTS = [
    {
        key: 'length',
        label: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
        test: (value) => value.length >= PASSWORD_MIN_LENGTH,
    },
    {
        key: 'uppercase',
        label: 'Una letra mayúscula',
        test: (value) => /[A-Z]/.test(value),
    },
    {
        key: 'lowercase',
        label: 'Una letra minúscula',
        test: (value) => /[a-z]/.test(value),
    },
    {
        key: 'number',
        label: 'Un número',
        test: (value) => /\d/.test(value),
    },
    {
        key: 'symbol',
        label: 'Un símbolo, por ejemplo: ! @ # $ % _',
        // `\w` ya incluye el guion bajo, por eso se agrega aparte: el backend
        // también lo acepta como carácter especial (`[^\w\s]|_`).
        test: (value) => /[^\w\s]|_/.test(value),
    },
];

/**
 * Estado de cada requisito para la contraseña actual.
 *
 * @param {string} [password] Contraseña a evaluar.
 * @returns {{ key: string, label: string, met: boolean }[]} Requisitos con su estado.
 */
export function getPasswordChecks(password = '') {
    return PASSWORD_REQUIREMENTS.map(({ key, label, test }) => ({
        key,
        label,
        met: test(password),
    }));
}
