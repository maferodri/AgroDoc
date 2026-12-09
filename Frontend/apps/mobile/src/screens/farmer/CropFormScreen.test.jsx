/**
 * Documento: pruebas del alta de cultivo móvil.
 * Confirman que el guardado permanece bloqueado hasta completar lote, tipo y
 * ubicación, y que el cuerpo enviado cumple el contrato `POST /crops`.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import { useCreateCrop, useCropTypes } from '@agrodoc/features';
import CropFormScreen from './CropFormScreen';

jest.mock('@agrodoc/features', () => {
    const formatDate = (text) => {
        const digits = text.replace(/\D/g, '').slice(0, 8);

        return [
            digits.slice(0, 2),
            digits.slice(2, 4),
            digits.slice(4, 8),
        ]
            .filter(Boolean)
            .join('/');
    };

    return {
        useCropTypes: jest.fn(),
        useCreateCrop: jest.fn(),
        createCropSchema: {
            safeParse: (value) => ({ success: true, data: value }),
        },
        formatCoordinates: ({ latitude, longitude }) =>
            `${latitude}° N, ${longitude}° W`,
        updatePlantingDateInput: (_current, next) => formatDate(next),
        isFuturePlantingDate: () => false,
        parsePlantingDate: (text) =>
            text === '10/12/2023' ? '2023-10-12' : null,
    };
});

jest.mock('../../config/location', () => ({
    getCurrentCoordinates: async () => ({
        latitude: 14.0833,
        longitude: -86.5833,
    }),
}));

const renderScreen = () =>
    render(
        <ThemeProvider theme={light}>
            <CropFormScreen
                onBack={jest.fn()}
                onOpenCrops={jest.fn()}
                onOpenDetail={jest.fn()}
            />
        </ThemeProvider>
    );

const saveButton = () =>
    screen.getByRole('button', { name: 'Guardar Cultivo' });

describe('CropFormScreen', () => {
    let mutate;

    beforeEach(() => {
        mutate = jest.fn();
        useCropTypes.mockReturnValue({
            data: [
                { id: 1, code: 'coffee', name_es: 'Café' },
                { id: 3, code: 'maize', name_es: 'Maíz' },
            ],
            isLoading: false,
            isError: false,
            isSuccess: true,
        });
        useCreateCrop.mockReturnValue({
            mutate,
            isPending: false,
            error: null,
        });
    });

    it('avisa cuando el catálogo llega vacío', async () => {
        useCropTypes.mockReturnValue({
            data: [],
            isLoading: false,
            isError: false,
            isSuccess: true,
        });

        await renderScreen();
        await fireEvent.press(
            screen.getByRole('button', { name: 'Tipo De Cultivo' })
        );

        expect(
            screen.getByText(
                'No hay tipos de cultivo registrados en el servidor.'
            )
        ).toBeTruthy();
    });

    it('bloquea el guardado hasta completar los campos obligatorios', async () => {
        await renderScreen();

        expect(saveButton().props.accessibilityState.disabled).toBe(true);

        await fireEvent.changeText(
            screen.getByPlaceholderText('Ej. Lote Norte 05'),
            'Lote Norte 05'
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Tipo De Cultivo' })
        );
        await fireEvent.press(screen.getByRole('button', { name: 'Maíz' }));

        // Sin coordenadas sigue bloqueado: el backend las exige.
        expect(saveButton().props.accessibilityState.disabled).toBe(true);

        await fireEvent.press(
            screen.getByRole('button', { name: 'Obtener Ubicación Actual' })
        );
        await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));

        await waitFor(() =>
            expect(saveButton().props.accessibilityState.disabled).toBe(false)
        );
    });

    it('envía el lote con la fecha convertida al formato del contrato', async () => {
        await renderScreen();

        await fireEvent.changeText(
            screen.getByPlaceholderText('Ej. Lote Norte 05'),
            '  Lote Norte 05 '
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Tipo De Cultivo' })
        );
        await fireEvent.press(screen.getByRole('button', { name: 'Maíz' }));
        await fireEvent.press(
            screen.getByRole('button', { name: 'Obtener Ubicación Actual' })
        );
        await fireEvent.press(screen.getByRole('button', { name: 'Permitir' }));
        await fireEvent.changeText(
            screen.getByPlaceholderText('MM/DD/YYYY'),
            '10122023'
        );

        await waitFor(() =>
            expect(saveButton().props.accessibilityState.disabled).toBe(false)
        );
        await fireEvent.press(saveButton());

        expect(mutate).toHaveBeenCalledWith(
            {
                name: 'Lote Norte 05',
                crop_type_id: 3,
                latitude: 14.0833,
                longitude: -86.5833,
                planted_on: '2023-10-12',
            },
            expect.any(Object)
        );
    });
});
