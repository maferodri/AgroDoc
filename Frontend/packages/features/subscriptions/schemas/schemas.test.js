/**
 * Documento: pruebas de los esquemas de pago.
 * Verifican que los montos inválidos no lleguen al backend.
 */
import { describe, expect, it } from 'vitest';
import { paymentSchema } from '../schemas/paymentSchemas.js';

describe('paymentSchema', () => {
    it('acepta un pago válido', () => {
        expect(
            paymentSchema.safeParse({
                amount: 199,
                currency: 'MXN',
                method: 'card',
            }).success
        ).toBe(true);
    });

    it('rechaza montos no positivos y monedas desconocidas', () => {
        expect(
            paymentSchema.safeParse({
                amount: 0,
                currency: 'MXN',
                method: 'card',
            }).success
        ).toBe(false);

        expect(
            paymentSchema.safeParse({
                amount: 99,
                currency: 'EUR',
                method: 'card',
            }).success
        ).toBe(false);
    });
});
