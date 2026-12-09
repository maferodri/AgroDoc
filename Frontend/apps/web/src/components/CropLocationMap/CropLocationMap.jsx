/**
 * Documento: mapa de selección de ubicación del lote (web).
 * Muestra OpenStreetMap con Leaflet y deja mover el punto tocando el mapa,
 * porque el GPS del navegador no siempre está sobre el cultivo. Avisa cada
 * cambio con `onChange` y recentra el punto cuando llega una coordenada
 * externa (p. ej. «Obtener Ubicación Actual»).
 */
import { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '@agrodoc/ui';
import { getStyles } from './CropLocationMap.styles';

/** Centro por defecto cuando aún no hay coordenadas (zona del seed). */
const DEFAULT_CENTER = [15.504, -88.025];
const DEFAULT_ZOOM = 13;
const FOCUS_ZOOM = 15;

/**
 * @param {{latitude: number, longitude: number}|null} coordinates Punto actual.
 * @param {(point: {latitude: number, longitude: number}) => void} [onChange]
 * @param {boolean} [readOnly] Solo muestra el punto, sin interacción ni edición.
 */
export function CropLocationMap({ coordinates, onChange, readOnly = false }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const drawMarkerRef = useRef(null);
    // Guarda el último punto elegido en el mapa para no recentrar al hacer clic.
    const pickedRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const colorsRef = useRef(theme.colors);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

    // Crea el mapa una sola vez: Leaflet maneja su propio DOM y no debe
    // reinicializarse en cada render.
    useEffect(() => {
        const map = L.map(containerRef.current, {
            center: DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
            scrollWheelZoom: false,
            interactive: !readOnly,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19,
        }).addTo(map);

        /** Dibuja o mueve el marcador del lote. */
        const drawMarker = (latlng) => {
            if (markerRef.current) {
                markerRef.current.setLatLng(latlng);
                return;
            }

            markerRef.current = L.circleMarker(latlng, {
                radius: 9,
                color: colorsRef.current.primary,
                weight: 3,
                fillColor: colorsRef.current.primary,
                fillOpacity: 0.35,
            }).addTo(map);
        };

        if (!readOnly) {
            map.on('click', (event) => {
                const point = {
                    latitude: event.latlng.lat,
                    longitude: event.latlng.lng,
                };

                pickedRef.current = point;
                drawMarker([point.latitude, point.longitude]);
                onChangeRef.current?.(point);
            });
        }

        mapRef.current = map;
        drawMarkerRef.current = drawMarker;

        return () => {
            map.remove();
            mapRef.current = null;
            markerRef.current = null;
            drawMarkerRef.current = null;
        };
    }, [readOnly]);

    // Refleja las coordenadas externas (GPS) y las centra si no vienen de un clic.
    useEffect(() => {
        const map = mapRef.current;

        if (!coordinates || !map) {
            return;
        }

        const latlng = [coordinates.latitude, coordinates.longitude];
        const picked = pickedRef.current;
        const isPick =
            picked?.latitude === coordinates.latitude &&
            picked?.longitude === coordinates.longitude;

        drawMarkerRef.current?.(latlng);

        if (!isPick) {
            map.setView(latlng, Math.max(map.getZoom(), FOCUS_ZOOM));
        }
    }, [coordinates]);

    return (
        <View
            ref={containerRef}
            accessibilityLabel={
                readOnly ? 'Ubicación del cultivo' : 'Mapa para ubicar el lote'
            }
            style={readOnly ? [styles.map, styles.readOnly] : styles.map}
        />
    );
}
