/**
 * Documento: pruebas de la barra lateral web.
 * Verifican las secciones de cada portal, el bloqueo por `disabledKeys`
 * y que cerrar sesión siempre dispare la acción.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { SidebarNav } from './SidebarNav';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('SidebarNav', () => {
    it('muestra las secciones del agricultor con Consultas seleccionada', () => {
        renderWithTheme(<SidebarNav />);

        expect(screen.getByText('AGRODOC')).toBeInTheDocument();
        expect(
            screen.getByText('SUSCRIPCIÓN PREMIUM')
        ).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Consultas' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        expect(screen.getByRole('tab', { name: 'Historial' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Cerrar Sesión' })).toBeInTheDocument();
    });

    it('muestra Consultas e Historial en el portal agrónomo', () => {
        renderWithTheme(
            <SidebarNav variant="agronomist" activeKey="history" />
        );

        expect(screen.getByText('Portal Agrónomo')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Consultas' })).toBeInTheDocument();
        expect(
            screen.getByRole('tab', { name: 'Historial' })
        ).toHaveAttribute('aria-selected', 'true');
        expect(
            screen.queryByRole('button', { name: 'SUSCRIPCIÓN PREMIUM' })
        ).not.toBeInTheDocument();
    });

    it('deshabilita las claves indicadas sin bloquear cerrar sesión', () => {
        renderWithTheme(
            <SidebarNav disabledKeys={['crops', 'premium', 'logout']} />
        );

        expect(screen.getByRole('tab', { name: 'Cultivos' })).toHaveAttribute(
            'aria-disabled',
            'true'
        );
        expect(
            screen.getByRole('button', { name: 'SUSCRIPCIÓN PREMIUM' })
        ).toHaveAttribute('aria-disabled', 'true');
        expect(
            screen.getByRole('tab', { name: 'Cerrar Sesión' })
        ).not.toHaveAttribute('aria-disabled', 'true');
    });

    it('muestra solo Usuarios habilitado en el portal administrador', () => {
        renderWithTheme(
            <SidebarNav
                variant="admin"
                disabledKeys={['dashboard', 'subscriptions', 'settings']}
            />
        );

        expect(screen.getByText('Portal Administrador')).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Usuarios' })).toHaveAttribute(
            'aria-selected',
            'true'
        );
        expect(
            screen.getByRole('tab', { name: 'Panel de Control' })
        ).toHaveAttribute('aria-disabled', 'true');
        expect(
            screen.getByRole('tab', { name: 'Suscripciones' })
        ).toHaveAttribute('aria-disabled', 'true');
        expect(screen.getByRole('tab', { name: 'Ajustes' })).toHaveAttribute(
            'aria-disabled',
            'true'
        );
        expect(
            screen.getByRole('tab', { name: 'Cerrar Sesión' })
        ).not.toHaveAttribute('aria-disabled', 'true');
        expect(
            screen.queryByRole('button', { name: 'SUSCRIPCIÓN PREMIUM' })
        ).not.toBeInTheDocument();
    });

    it('dispara el cierre de sesión en el portal administrador', () => {
        const onLogout = vi.fn();
        renderWithTheme(
            <SidebarNav variant="admin" onLogout={onLogout} />
        );

        fireEvent.click(screen.getByRole('tab', { name: 'Cerrar Sesión' }));

        expect(onLogout).toHaveBeenCalledTimes(1);
    });
});
