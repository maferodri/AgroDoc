/**
 * Documento: pruebas de la edición de cultivo móvil.
 * Confirman que lote y fecha se muestran como solo lectura, que la ubicación no
 * se edita, que el PATCH envía solo tipo/estado/etapa y que eliminar pide
 * confirmación.
 */
import {
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import {
    useCropTypes,
    useDeleteCrop,
    useUpdateCrop,
} from '@agrodoc/features';
import CropEditScreen from './CropEditScreen';

jest.mock('@agrodoc/features', () => ({
    useCropTypes: jest.fn(),
    useUpdateCrop: jest.fn(),
    useDeleteCrop: jest.fn(),
    updateCropSchema: {
        safeParse: (value) => ({ success: true, data: value }),
    },
    CROP_STATUS_LABELS: {
        active: 'Activo',
        harvested: 'Cosechado',
        discarded: 'Descartado',
    },
    formatCoordinates: ({ latitude, longitude }) =>
        `${latitude}° N, ${longitude}° W`,
    formatCropDate: () => '10 Ene 2026',
}));

const crop = {
    id: '88888888-8888-4888-8888-888888888888',
    crop_type_id: 3,
    name: 'Lote Norte 05',
    planted_on: '2026-01-10',
    growth_stage: 'Floración',
    status: 'active',
    latitude: 14.0833,
    longitude: -86.5833,
};

const renderScreen = () =>
    render(
        <ThemeProvider theme={light}>
            <CropEditScreen
                crop={crop}
                onBack={jest.fn()}
                onOpenCrops={jest.fn()}
                onOpenDetail={jest.fn()}
            />
        </ThemeProvider>
    );

describe('CropEditScreen', () => {
    let updateMutate;
    let deleteMutate;

    beforeEach(() => {
        updateMutate = jest.fn();
        deleteMutate = jest.fn();
        useCropTypes.mockReturnValue({
            data: [
                { id: 1, code: 'coffee', name_es: 'Café' },
                { id: 3, code: 'maize', name_es: 'Maíz' },
            ],
            isPending: false,
            isError: false,
            isSuccess: true,
        });
        useUpdateCrop.mockReturnValue({
            mutate: updateMutate,
            isPending: false,
            error: null,
        });
        useDeleteCrop.mockReturnValue({
            mutate: deleteMutate,
            isPending: false,
            error: null,
        });
    });

    it('muestra lote, fecha y ubicación como solo lectura', async () => {
        await renderScreen();

        expect(screen.getByText('Lote Norte 05')).toBeTruthy();
        expect(screen.getByText('10 Ene 2026')).toBeTruthy();
        expect(
            screen.getByText('La Ubicación No Se Puede Editar')
        ).toBeTruthy();
    });

    it('envía solo tipo, estado y etapa al PATCH', async () => {
        await renderScreen();

        await fireEvent.changeText(
            screen.getByDisplayValue('Floración'),
            '  Maduración '
        );
        await fireEvent.press(
            screen.getByRole('button', { name: 'Guardar Edición' })
        );

        await waitFor(() =>
            expect(updateMutate).toHaveBeenCalledWith(
                {
                    id: crop.id,
                    payload: {
                        crop_type_id: 3,
                        status: 'active',
                        growth_stage: 'Maduración',
                    },
                },
                expect.any(Object)
            )
        );
    });

    it('pide confirmación antes de eliminar el cultivo', async () => {
        await renderScreen();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Eliminar Cultivo' })
        );

        expect(
            screen.getByText(
                'El cultivo se marcará como descartado y dejará de estar activo.'
            )
        ).toBeTruthy();

        await fireEvent.press(
            screen.getByRole('button', { name: 'Eliminar' })
        );

        expect(deleteMutate).toHaveBeenCalledWith(
            crop.id,
            expect.any(Object)
        );
    });
});
