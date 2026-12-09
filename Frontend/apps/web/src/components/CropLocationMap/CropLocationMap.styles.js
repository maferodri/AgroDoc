/**
 * Documento: estilos del mapa de selección de cultivo web.
 * Caja alta con esquinas del sistema para que Leaflet llene el contenedor.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, radius }) =>
    StyleSheet.create({
        map: {
            height: 300,
            backgroundColor: colors.neutralSoft,
            borderRadius: radius.md,
            overflow: 'hidden',
        },
        // Solo lectura: se atenúa para comunicar que la ubicación es inmutable.
        readOnly: {
            opacity: 0.6,
        },
    });
