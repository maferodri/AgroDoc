/**
 * Documento: pruebas de la molécula ListNavigator.
 * Verifican la ventana de tres páginas, los extremos y el cambio de página.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { ListNavigator, getVisiblePages } from './ListNavigator';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('getVisiblePages', () => {
    it('centra la página actual dentro de la ventana de tres', () => {
        expect(getVisiblePages(1, 5)).toEqual([1, 2, 3]);
        expect(getVisiblePages(3, 5)).toEqual([2, 3, 4]);
        expect(getVisiblePages(5, 5)).toEqual([3, 4, 5]);
    });

    it('muestra solo las páginas existentes al inicio', () => {
        expect(getVisiblePages(1, 2)).toEqual([1, 2]);
        expect(getVisiblePages(1, 1)).toEqual([1]);
    });
});

describe('ListNavigator', () => {
    it('deshabilita Anterior en la primera página', () => {
        renderWithTheme(<ListNavigator page={1} totalPages={5} />);

        expect(
            screen.getByRole('button', { name: 'Anterior' })
        ).toHaveAttribute('aria-disabled', 'true');
        expect(
            screen.getByRole('button', { name: 'Página 1' })
        ).toHaveAttribute('aria-current', 'page');
    });

    it('cambia a la página siguiente', () => {
        const onChange = vi.fn();
        renderWithTheme(
            <ListNavigator page={2} totalPages={5} onChange={onChange} />
        );

        fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

        expect(onChange).toHaveBeenCalledWith(3);
    });
});
