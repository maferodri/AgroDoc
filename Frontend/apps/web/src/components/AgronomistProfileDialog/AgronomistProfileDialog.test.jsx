/**
 * Documento: pruebas del diálogo de perfil de agrónomo.
 * Verifican que los campos se envían y que se puede omitir el formulario.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { AgronomistProfileDialog } from './AgronomistProfileDialog';

const user = {
    id: '1',
    full_name: 'María Rodríguez',
    email: 'maria.r@agrodoc.com',
    role: 'agronomist',
    is_active: true,
    created_at: '2023-11-05T00:00:00.000Z',
};

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('AgronomistProfileDialog', () => {
    it('envía la especialidad y la colegiación', () => {
        const onSave = vi.fn();

        renderWithTheme(
            <AgronomistProfileDialog visible user={user} onSave={onSave} />
        );

        fireEvent.change(screen.getByLabelText('Especialidad'), {
            target: { value: 'Fitopatología' },
        });
        fireEvent.change(screen.getByLabelText('Número de colegiación'), {
            target: { value: 'AGR-1234' },
        });
        fireEvent.click(
            screen.getByRole('button', { name: 'Guardar perfil' })
        );

        expect(onSave).toHaveBeenCalledWith({
            specialty: 'Fitopatología',
            license_number: 'AGR-1234',
        });
    });

    it('permite omitir el perfil', () => {
        const onCancel = vi.fn();

        renderWithTheme(
            <AgronomistProfileDialog
                visible
                user={user}
                onSave={vi.fn()}
                onCancel={onCancel}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Omitir' }));

        expect(onCancel).toHaveBeenCalled();
    });
});
