/**
 * Documento: pruebas del mapa de ubicación móvil.
 * Verifican la región centrada, los límites de zoom y que el modo solo lectura
 * no permita colocar el punto.
 */
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '@agrodoc/ui';
import { light } from '@agrodoc/tokens';
import {
    CropLocationMap,
    DEFAULT_DELTA,
    regionFor,
    zoomRegion,
} from './CropLocationMap';

const renderMap = (props) =>
    render(
        <ThemeProvider theme={light}>
            <CropLocationMap {...props} />
        </ThemeProvider>
    );

describe('CropLocationMap', () => {
    it('centra la región en el punto recibido', () => {
        expect(regionFor({ latitude: 14, longitude: -87 })).toEqual({
            latitude: 14,
            longitude: -87,
            latitudeDelta: DEFAULT_DELTA,
            longitudeDelta: DEFAULT_DELTA,
        });
    });

    it('limita el zoom entre un mínimo y un máximo', () => {
        const base = regionFor({ latitude: 14, longitude: -87 }, 0.02);

        expect(zoomRegion(base, 0.5).latitudeDelta).toBe(0.01);
        expect(zoomRegion(base, 1000).latitudeDelta).toBe(0.5);
        expect(zoomRegion(base, 0.000001).latitudeDelta).toBe(0.0005);
    });

    it('en solo lectura no permite colocar el punto y mantiene el zoom', async () => {
        const { getByTestId, getByRole } = await renderMap({
            coordinates: { latitude: 14, longitude: -87 },
            readOnly: true,
        });

        expect(getByTestId('map-view').props.onPress).toBeUndefined();
        expect(getByRole('button', { name: 'Acercar' })).toBeTruthy();
        expect(getByRole('button', { name: 'Alejar' })).toBeTruthy();
    });
});
