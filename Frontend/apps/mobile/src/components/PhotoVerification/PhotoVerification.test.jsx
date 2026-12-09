/**
 * Documento: pruebas del organismo de verificación de la foto.
 * Confirma la foto, las acciones fijas y el consejo de iluminación.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import { PhotoVerification } from './PhotoVerification';

const renderWithTheme = (ui) =>
    render(<ThemeProvider theme={light}>{ui}</ThemeProvider>);

const PHOTO = { uri: 'file:///tmp/cultivo.jpg' };

describe('PhotoVerification', () => {
    it('muestra la foto, las acciones y el consejo', async () => {
        const onRetake = jest.fn();
        const onContinue = jest.fn();

        await renderWithTheme(
            <PhotoVerification
                photo={PHOTO}
                onRetake={onRetake}
                onContinue={onContinue}
            />
        );

        expect(
            screen.getByRole('image', { name: 'Foto lista para analizar' })
        ).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Repetir' })
        );
        expect(onRetake).toHaveBeenCalled();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Usar foto' })
        );
        expect(onContinue).toHaveBeenCalled();

        // En nativo la galería no está disponible.
        expect(
            screen.queryByRole('button', { name: 'Subir desde galería' })
        ).toBeNull();
        expect(screen.getByText('Buena Iluminación')).toBeTruthy();
    });

    it('muestra la galería cuando está habilitada', async () => {
        const onGallery = jest.fn();

        await renderWithTheme(
            <PhotoVerification
                photo={PHOTO}
                galleryDisabled={false}
                onGallery={onGallery}
            />
        );

        await fireEvent.press(
            screen.getByRole('button', { name: 'Subir desde galería' })
        );
        expect(onGallery).toHaveBeenCalled();
    });
});
