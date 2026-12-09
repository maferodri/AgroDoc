/**
 * Documento: pruebas del panel de detalle de consulta (web).
 * Comprueban que el estado sea visible y que "Marcar como resuelta" respete la
 * regla del backend: primero debe existir una respuesta del agrónomo y una
 * etiqueta o veredicto del modelo.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { ConsultationDetail } from './ConsultationDetail';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

const consultation = {
    id: 'c1111111-1111-4111-8111-111111111111',
    diagnosis_id: 'd1111111-1111-4111-8111-111111111111',
    requester_id: '22222222-2222-4222-8222-222222222222',
    agronomist_id: '33333333-3333-4333-8333-333333333333',
    status: 'assigned',
    image_path:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    model_label: 'maize_leaf_spot',
    model_confidence: 0.42,
    verified_label: null,
    model_was_correct: null,
    confidence_percent: 42,
    crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
    created_at: '2026-01-12T09:15:00.000Z',
};

const message = {
    id: 'm1',
    consultation_id: consultation.id,
    author_id: consultation.requester_id,
    author_role: 'farmer',
    body: 'Las hojas tienen manchas amarillas.',
    created_at: '2026-01-12T09:20:00.000Z',
};

describe('ConsultationDetail (resolución)', () => {
    it('muestra el estado del caso', () => {
        renderWithTheme(<ConsultationDetail consultation={consultation} />);

        expect(screen.getByText('En revisión')).toBeInTheDocument();
    });

    it('no permite resolver si el agrónomo aún no respondió', () => {
        const onResolve = vi.fn();

        renderWithTheme(
            <ConsultationDetail
                consultation={consultation}
                messages={[message]}
                onResolve={onResolve}
            />
        );

        fireEvent.click(screen.getByRole('radio', { name: 'Sí acertó' }));
        expect(
            screen.getByText(/Envía tu respuesta al agricultor/)
        ).toBeInTheDocument();

        fireEvent.click(
            screen.getByRole('button', { name: 'Marcar como resuelta' })
        );
        expect(onResolve).not.toHaveBeenCalled();
    });

    it('permite resolver después de responder y elegir el veredicto', () => {
        const onResolve = vi.fn();

        renderWithTheme(
            <ConsultationDetail
                consultation={{ ...consultation, status: 'answered' }}
                messages={[
                    message,
                    { ...message, id: 'm2', author_role: 'agronomist', author_id: consultation.agronomist_id },
                ]}
                onResolve={onResolve}
            />
        );

        fireEvent.click(screen.getByRole('radio', { name: 'Sí acertó' }));
        expect(
            screen.queryByText(/Envía tu respuesta al agricultor/)
        ).not.toBeInTheDocument();

        fireEvent.click(
            screen.getByRole('button', { name: 'Marcar como resuelta' })
        );
        expect(onResolve).toHaveBeenCalledTimes(1);
    });
});
