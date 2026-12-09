/**
 * Documento: pruebas del organismo CropCard.
 * Confirma que el nombre y el detalle llegan por props.
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { CropCard } from './CropCard';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('CropCard', () => {
    it('muestra el lote y su etapa', () => {
        renderWithTheme(
            <CropCard name="Maíz Amarillo" subtitle="Etapa: Floración" />
        );

        expect(screen.getByText('Maíz Amarillo')).toBeInTheDocument();
        expect(screen.getByText('Etapa: Floración')).toBeInTheDocument();
    });

    it('omite el detalle cuando no hay datos', () => {
        renderWithTheme(<CropCard name="Tomates" />);

        expect(screen.getByText('Tomates')).toBeInTheDocument();
        expect(screen.queryByText(/Etapa:/)).not.toBeInTheDocument();
    });

    it('muestra el tipo de cultivo cuando llega por props', () => {
        renderWithTheme(
            <CropCard name="Lote Norte" typeName="Café" typeCode="coffee" />
        );

        expect(screen.getByText('Lote Norte')).toBeInTheDocument();
        expect(screen.getByText('Café')).toBeInTheDocument();
    });
});
