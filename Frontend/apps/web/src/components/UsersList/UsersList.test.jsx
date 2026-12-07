/**
 * Documento: pruebas del organismo UsersList.
 * Verifican el recorte por página, el pie de resultados y las acciones.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { UsersList } from './UsersList';

const users = [
    {
        id: '1',
        full_name: 'Carlos Estévez',
        email: 'carlos.e@agricola.com',
        role: 'farmer',
        is_active: true,
        created_at: '2023-10-12T00:00:00.000Z',
    },
    {
        id: '2',
        full_name: 'María Rodríguez',
        email: 'maria.r@agrodoc.com',
        role: 'agronomist',
        is_active: true,
        created_at: '2023-11-05T00:00:00.000Z',
    },
    {
        id: '3',
        full_name: 'Juan López',
        email: 'j.lopez@fincanorte.com',
        role: 'farmer',
        is_active: false,
        created_at: '2023-08-22T00:00:00.000Z',
    },
    {
        id: '4',
        full_name: 'Ana Administradora',
        email: 'ana.admin@agrodoc.com',
        role: 'admin',
        is_active: true,
        created_at: '2023-09-01T00:00:00.000Z',
    },
];

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('UsersList', () => {
    it('muestra solo los usuarios de la página actual', () => {
        renderWithTheme(<UsersList users={users} page={1} pageSize={3} />);

        expect(screen.getByText('Carlos Estévez')).toBeInTheDocument();
        expect(screen.getByText('Juan López')).toBeInTheDocument();
        expect(screen.queryByText('Ana Administradora')).not.toBeInTheDocument();
        expect(
            screen.getByText('Mostrando 1 a 3 de 4 usuarios')
        ).toBeInTheDocument();
    });

    it('cambia de página y dispara las opciones del usuario', async () => {
        const onPageChange = vi.fn();
        const onOptionsPress = vi.fn();

        renderWithTheme(
            <UsersList
                users={users}
                page={1}
                pageSize={3}
                onPageChange={onPageChange}
                onOptionsPress={onOptionsPress}
            />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
        fireEvent.click(
            screen.getByRole('button', { name: 'Opciones de Carlos Estévez' })
        );

        expect(onPageChange).toHaveBeenCalledWith(2);
        await waitFor(() => expect(onOptionsPress).toHaveBeenCalled());
        expect(onOptionsPress.mock.calls[0][0]).toEqual(users[0]);
    });

    it('muestra roles, estados y fecha de ingreso', () => {
        renderWithTheme(<UsersList users={users} page={1} pageSize={3} />);

        expect(screen.getAllByText('Agricultor').length).toBeGreaterThan(0);
        expect(screen.getByText('Agrónomo')).toBeInTheDocument();
        expect(screen.getAllByText('ACTIVO').length).toBeGreaterThan(0);
        expect(screen.getByText('INACTIVO')).toBeInTheDocument();
        expect(screen.getByText(/12 Oct/)).toBeInTheDocument();
    });
});
