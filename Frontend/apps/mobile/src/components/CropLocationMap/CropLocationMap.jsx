/**
 * Documento: mapa de selección de ubicación del lote (móvil).
 * Usa react-native-maps con la misma lógica que la web: tocar el mapa mueve el
 * punto, las coordenadas externas (GPS) recentran y `readOnly` solo muestra la
 * ubicación sin permitir moverla. Los botones +/− funcionan en ambas vistas.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './CropLocationMap.styles';

/** Centro por defecto cuando aún no hay coordenadas (zona del seed). */
const DEFAULT_COORDINATES = { latitude: 15.504, longitude: -88.025 };
export const DEFAULT_DELTA = 0.02;
const FOCUS_DELTA = 0.006;
const MIN_DELTA = 0.0005;
const MAX_DELTA = 0.5;

/**
 * Región de `react-native-maps` centrada en un punto.
 *
 * @param {{latitude: number, longitude: number}} point Coordenadas.
 * @param {number} [latitudeDelta] Tamaño visible de la región.
 */
export function regionFor({ latitude, longitude }, latitudeDelta = DEFAULT_DELTA) {
    return { latitude, longitude, latitudeDelta, longitudeDelta: latitudeDelta };
}

/**
 * Escala una región para acercar/alejar, con límites para no perderse.
 *
 * @param {object} region Región actual.
 * @param {number} factor Menor que 1 acerca; mayor que 1 aleja.
 */
export function zoomRegion(region, factor) {
    const latitudeDelta = Math.min(
        Math.max(region.latitudeDelta * factor, MIN_DELTA),
        MAX_DELTA
    );

    return { ...region, latitudeDelta, longitudeDelta: latitudeDelta };
}

/**
 * @param {{latitude: number, longitude: number}|null} coordinates Punto actual.
 * @param {(point: {latitude: number, longitude: number}) => void} [onChange]
 * @param {boolean} [readOnly] Solo muestra el punto, sin interacción ni edición.
 */
export function CropLocationMap({ coordinates, onChange, readOnly = false }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const mapRef = useRef(null);
    const regionRef = useRef(null);
    // Guarda el último punto elegido en el mapa para no recentrar al tocarlo.
    const pickedRef = useRef(null);

    // La región inicial solo se calcula al montar para no reiniciar el mapa.
    const [initialRegion] = useState(() =>
        regionFor(
            coordinates ?? DEFAULT_COORDINATES,
            coordinates ? FOCUS_DELTA : DEFAULT_DELTA
        )
    );

    // Refleja las coordenadas externas (GPS) sin recentrar un punto ya tocado.
    useEffect(() => {
        if (!coordinates || !mapRef.current) {
            return;
        }

        const picked = pickedRef.current;
        const isPick =
            picked?.latitude === coordinates.latitude &&
            picked?.longitude === coordinates.longitude;

        if (!isPick) {
            mapRef.current.animateToRegion(
                regionFor(coordinates, FOCUS_DELTA),
                250
            );
        }
    }, [coordinates]);

    /** Tocar el mapa coloca el punto del lote (solo en modo editable). */
    const handlePress = (event) => {
        const next = event.nativeEvent.coordinate;

        pickedRef.current = next;
        onChange?.(next);
    };

    /** Acerca o aleja el mapa desde los botones, sin tocar el punto. */
    const handleZoom = (factor) => {
        const next = zoomRegion(regionRef.current ?? initialRegion, factor);

        regionRef.current = next;
        mapRef.current?.animateToRegion(next, 200);
    };

    return (
        <View style={styles.wrapper}>
            <MapView
                ref={mapRef}
                style={styles.map}
                initialRegion={initialRegion}
                accessibilityLabel={
                    readOnly ? 'Ubicación del cultivo' : 'Mapa para ubicar el lote'
                }
                onPress={readOnly ? undefined : handlePress}
                onRegionChangeComplete={(region) => {
                    regionRef.current = region;
                }}
                // El mapa vive dentro de un ScrollView: el arrastre de un dedo
                // debe desplazar el formulario. El zoom queda en los botones.
                scrollEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
                toolbarEnabled={false}
            >
                {coordinates ? (
                    <Marker
                        coordinate={coordinates}
                        pinColor={theme.colors.primary}
                    />
                ) : null}
            </MapView>

            {readOnly ? (
                <View pointerEvents="none" style={styles.veil} />
            ) : null}

            <View style={styles.zoomControls}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Acercar"
                    onPress={() => handleZoom(0.5)}
                    style={styles.zoomButton}
                >
                    <Text variant="subtitle" color="primary">
                        +
                    </Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Alejar"
                    onPress={() => handleZoom(2)}
                    style={styles.zoomButton}
                >
                    <Text variant="subtitle" color="primary">
                        −
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
