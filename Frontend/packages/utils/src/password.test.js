/**
 * Documento: pruebas de la política de contraseñas compartida.
 * Verifican que el checklist en vivo coincida con las reglas del backend.
 */
import { describe, expect, it } from 'vitest';
import { getPasswordChecks } from './password.js';

describe('getPasswordChecks', () => {
    it('marca todos los requisitos cuando la contraseña es válida', () => {
        const checks = getPasswordChecks('AgroDoc123!');

        expect(checks.every((check) => check.met)).toBe(true);
    });

    it('señala el requisito que falta', () => {
        const checks = getPasswordChecks('agrodoc123');

        expect(checks.find((check) => check.key === 'uppercase')?.met).toBe(
            false
        );
        expect(checks.find((check) => check.key === 'symbol')?.met).toBe(false);
    });

    it('acepta el guion bajo como símbolo, igual que el backend', () => {
        const checks = getPasswordChecks('AgroDoc123_');

        expect(checks.every((check) => check.met)).toBe(true);
    });
});
