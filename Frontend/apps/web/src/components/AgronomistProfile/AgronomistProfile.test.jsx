/**
 * Documento: pruebas del panel del agrónomo (web).
 * Comprueban que los componentes rendericen la forma real del contrato
 * (`ConsultationListItem` con `image_url`/`confidence_percent`/`crop`) y que
 * la tarjeta del perfil use el perfil que devuelve `GET /agronomists`.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { AgronomistProfile } from '../AgronomistProfile';
import { ConsultationInbox } from '../ConsultationInbox';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

const consultation = {
    id: 'c1111111-1111-4111-8111-111111111111',
    requester_id: '22222222-2222-4222-8222-222222222222',
    agronomist_id: null,
    status: 'assigned',
    image_url:
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    model_label: 'maize_leaf_spot',
    model_confidence: 0.42,
    confidence_percent: 42,
    verified_label: null,
    crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
    created_at: '2026-01-12T09:15:00.000Z',
};

describe('ConsultationInbox (contrato)', () => {
    it('muestra etiqueta humanizada, confianza y cultivo del list item', () => {
        renderWithTheme(<ConsultationInbox consultations={[consultation]} />);

        expect(screen.getByText('Maize Leaf Spot')).toBeInTheDocument();
        expect(screen.getByText('Confianza 42%')).toBeInTheDocument();
        expect(screen.getByText('Maíz · Lote Norte')).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: 'Foto del cultivo' })
        ).toBeInTheDocument();
    });

    it('abre la consulta seleccionada', () => {
        const onSelect = vi.fn();

        renderWithTheme(
            <ConsultationInbox
                consultations={[consultation]}
                onSelect={onSelect}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: /Consulta/ }));

        expect(onSelect).toHaveBeenCalledWith(consultation.id);
    });
});

describe('AgronomistProfile', () => {
    it('muestra especialidad, licencia y disponibilidad', () => {
        renderWithTheme(
            <AgronomistProfile
                account={{ full_name: 'Carlos Agrónomo', email: 'c@agrodoc.com' }}
                profile={{
                    user_id: '33333333-3333-4333-8333-333333333333',
                    specialty: 'Fitopatología',
                    license_number: 'AGR-1234',
                    is_available: true,
                }}
            />
        );

        expect(screen.getByText('Carlos Agrónomo')).toBeInTheDocument();
        expect(screen.getByText('Fitopatología')).toBeInTheDocument();
        expect(screen.getByText('AGR-1234')).toBeInTheDocument();
        expect(screen.getByText('DISPONIBLE')).toBeInTheDocument();
    });

    it('en modo edición cambia la disponibilidad con onSave', () => {
        const onSave = vi.fn();

        renderWithTheme(
            <AgronomistProfile
                account={{ full_name: 'Carlos Agrónomo', email: 'c@agrodoc.com' }}
                profile={{
                    user_id: '33333333-3333-4333-8333-333333333333',
                    specialty: 'Fitopatología',
                    license_number: 'AGR-1234',
                    is_available: true,
                }}
                canEdit
                onSave={onSave}
            />
        );

        fireEvent.click(
            screen.getByRole('checkbox', {
                name: 'Disponible para nuevas consultas',
            })
        );

        expect(onSave).toHaveBeenCalledWith({ is_available: false });
    });
});
