/**
 * Documento: persistencia local de la sesión de auth.
 * En web usa `sessionStorage` para que cada pestaña tenga su propia sesión
 * (con `localStorage` la última pestaña en iniciar sesión pisaba a las demás);
 * en móvil mantiene la sesión en memoria hasta que se conecte un almacenamiento
 * seguro (pendiente en apps/mobile).
 */
import { storedSessionSchema } from '../schemas/authSchemas.js';

const STORAGE_KEY = 'agrodoc.auth.session';

// Respaldo en memoria para plataformas sin `sessionStorage` (React Native).
let memorySession = null;

// Versiones anteriores guardaban la sesión en `localStorage`, compartida por
// todas las pestañas. Se borra para no dejar tokens huérfanos de otro usuario.
try {
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
    }
} catch {
    // Almacenamiento bloqueado (modo privado): no hay nada que borrar.
}

/** Devuelve el almacenamiento de la pestaña si existe; nunca lanza en otros entornos. */
function getWebStorage() {
    try {
        return typeof sessionStorage === 'undefined' ? null : sessionStorage;
    } catch {
        return null;
    }
}

/**
 * Lee la sesión guardada y la valida contra el contrato.
 * Si el contenido está corrupto se descarta para no romper el arranque.
 *
 * @returns {object|null} Sesión válida o `null`.
 */
export function readStoredSession() {
    const storage = getWebStorage();
    const raw = storage?.getItem(STORAGE_KEY);

    if (!raw) {
        return memorySession;
    }

    try {
        return storedSessionSchema.parse(JSON.parse(raw));
    } catch {
        storage.removeItem(STORAGE_KEY);
        return null;
    }
}

/**
 * Guarda la sesión para restaurarla en la próxima carga de la app.
 *
 * @param {{ access_token: string, refresh_token: string, user: object }} session
 */
export function writeStoredSession(session) {
    const value = storedSessionSchema.parse(session);
    memorySession = value;

    try {
        getWebStorage()?.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch {
        // Sin cuota o en modo privado: queda el respaldo en memoria.
    }
}

/** Elimina la sesión persistida al cerrar sesión o expirar el token. */
export function clearStoredSession() {
    memorySession = null;

    try {
        getWebStorage()?.removeItem(STORAGE_KEY);
    } catch {
        // Nada que limpiar si el almacenamiento no está disponible.
    }
}
