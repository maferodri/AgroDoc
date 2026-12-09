/**
 * Documento: mapa de ubicación del lote para el build web del móvil.
 * `react-native-maps` no tiene implementación web, así que aquí se usa Leaflet
 * con la misma lógica que la app web: tocar el mapa mueve el punto, las
 * coordenadas externas (GPS) recentran y `readOnly` solo muestra la ubicación.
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
    // Guarda el último punto elegido en el mapa para no recentrar al tocarlo.
    const pickedRef = useRef(null);
    const onChangeRef = useRef(onChange);
    const colorsRef = useRef(theme.colors);

    useEffect(() => {
        onChangeRef.current = onChange;
    }, [onChange]);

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
            style={readOnly ? [styles.webMap, styles.webReadOnly] : styles.webMap}
        />
    );
}
