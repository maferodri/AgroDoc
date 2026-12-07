/**
 * Documento: pruebas del diálogo de cambio de rol.
 * Verifican la lista de roles, el rol de agrónomo deshabilitado y la
 * confirmación del rol elegido.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { ChangeRoleDialog } from './ChangeRoleDialog';

const farmer = {
    id: '1',
    full_name: 'María Rodríguez',
    email: 'maria.r@agrodoc.com',
    role: 'farmer',
    is_active: true,
    created_at: '2023-11-05T00:00:00.000Z',
};

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

/** Envoltorio que replica el control del rol desde el padre. */
function ControlledDialog({ onConfirm, role = farmer.role }) {
    const [selected, setSelected] = useState(role);

    return (
        <ChangeRoleDialog
            visible
            user={farmer}
            selectedRole={selected}
            onSelectRole={setSelected}
            onConfirm={onConfirm}
            onCancel={vi.fn()}
        />
    );
}

describe('ChangeRoleDialog', () => {
    it('muestra los roles y deja agrónomo deshabilitado', () => {
        renderWithTheme(<ControlledDialog onConfirm={vi.fn()} />);

        expect(screen.getByText('Cambiar Rol')).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Agricultor' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Administrador' })
        ).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Agrónomo' })
        ).toHaveAttribute('aria-disabled', 'true');
    });

    it('confirma el rol seleccionado', () => {
        const onConfirm = vi.fn();

        renderWithTheme(<ControlledDialog onConfirm={onConfirm} />);

        fireEvent.click(screen.getByRole('radio', { name: 'Administrador' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Confirmar Cambio' })
        );

        expect(onConfirm).toHaveBeenCalledWith('admin');
    });

    it('bloquea la confirmación cuando el rol no cambia', () => {
        renderWithTheme(<ControlledDialog onConfirm={vi.fn()} />);

        expect(
            screen.getByRole('button', { name: 'Confirmar Cambio' })
        ).toBeDisabled();
    });
});
