/**
 * Documento: pruebas de la barra inferior móvil.
 * Confirma que Inicio, Cultivos, Historial, Ajustes y la cámara quedan habilitados.
 */
import { render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import { BottomNav } from './BottomNav';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

describe('BottomNav', () => {
    it('deja disponibles Inicio, Cultivos, Historial, Ajustes y la cámara', async () => {
        await renderWithTheme(<BottomNav />);

        expect(
            screen.getByRole('tab', { name: 'Inicio', selected: true })
        ).toBeTruthy();
        expect(
            screen.getByRole('button', { name: 'Fotografía' })
        ).toBeTruthy();
        expect(
            screen.getByRole('tab', { name: 'Cultivos', disabled: false })
        ).toBeTruthy();
        expect(
            screen.getByRole('tab', { name: 'Historial', disabled: false })
        ).toBeTruthy();
        expect(
            screen.getByRole('tab', { name: 'Ajustes', disabled: false })
        ).toBeTruthy();
    });

    it('deshabilita la cámara cuando captureDisabled es true', async () => {
        await renderWithTheme(<BottomNav captureDisabled />);

        expect(
            screen.getByRole('button', { name: 'Fotografía', disabled: true })
        ).toBeTruthy();
    });

    it('muestra solo las secciones recibidas y oculta la cámara', async () => {
        await renderWithTheme(
            <BottomNav
                showCapture={false}
                activeKey="history"
                items={[
                    { key: 'inbox', icon: 'chat', label: 'Consultas' },
                    { key: 'history', icon: 'history', label: 'Historial' },
                ]}
            />
        );

        expect(
            screen.getByRole('tab', { name: 'Consultas', disabled: false })
        ).toBeTruthy();
        expect(
            screen.getByRole('tab', { name: 'Historial', selected: true })
        ).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Fotografía' })
        ).toBeNull();
    });
});
