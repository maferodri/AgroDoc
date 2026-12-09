/**
 * Documento: pruebas del mapa de selección de cultivo web.
 * Simulan Leaflet porque jsdom no dibuja mapas; verifican que el clic
 * devuelva coordenadas y que una coordenada externa centre el mapa.
 */
import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { light } from '@agrodoc/tokens';
import { ThemeProvider } from '@agrodoc/ui';
import { CropLocationMap } from './CropLocationMap';

const leaflet = vi.hoisted(() => {
    const state = { click: null };
    const marker = { setLatLng: vi.fn(), addTo: vi.fn() };
    const map = {
        on: (event, handler) => {
            if (event === 'click') {
                state.click = handler;
            }
        },
        setView: vi.fn(),
        getZoom: () => 13,
        remove: vi.fn(),
    };

    marker.addTo.mockReturnValue(marker);

    return {
        state,
        marker,
        map,
        api: {
            map: vi.fn(() => map),
            tileLayer: vi.fn(() => ({ addTo: vi.fn() })),
            circleMarker: vi.fn(() => marker),
        },
    };
});

vi.mock('leaflet', () => ({ default: leaflet.api }));

const renderMap = (props) =>
    render(
        <ThemeProvider theme={light}>
            <CropLocationMap {...props} />
        </ThemeProvider>
    );

describe('CropLocationMap', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        leaflet.state.click = null;
    });

    it('devuelve las coordenadas del punto tocado en el mapa', () => {
        const onChange = vi.fn();
        renderMap({ coordinates: null, onChange });

        act(() => leaflet.state.click({ latlng: { lat: 14.5, lng: -87.2 } }));

        expect(leaflet.api.circleMarker).toHaveBeenCalledWith(
            [14.5, -87.2],
            expect.any(Object)
        );
        expect(onChange).toHaveBeenCalledWith({
            latitude: 14.5,
            longitude: -87.2,
        });
    });

    it('centra el mapa al recibir una coordenada externa', () => {
        renderMap({
            coordinates: { latitude: 15.5, longitude: -88.1 },
            onChange: vi.fn(),
        });

        expect(leaflet.api.circleMarker).toHaveBeenCalled();
        expect(leaflet.map.setView).toHaveBeenCalledWith([15.5, -88.1], 15);
    });

    it('en modo solo lectura no registra clic ni controles', () => {
        renderMap({
            coordinates: { latitude: 14, longitude: -87 },
            readOnly: true,
        });

        expect(leaflet.api.map).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({ interactive: false })
        );
        expect(leaflet.state.click).toBeNull();
    });
});
