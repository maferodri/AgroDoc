/**
 * Documento: estilos del mapa de selección de cultivo móvil.
 * Recuadro con esquinas del sistema, velo de solo lectura y botones de zoom.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        wrapper: {
            borderRadius: radius.md,
            overflow: 'hidden',
        },
        map: {
            height: spacing.xxl * 4,
        },
        // Solo lectura: se aclara el mapa para comunicar que no se puede editar.
        veil: {
            ...StyleSheet.absoluteFillObject,
            backgroundColor: colors.surface,
            opacity: 0.35,
        },
        zoomControls: {
            position: 'absolute',
            top: spacing.sm,
            right: spacing.sm,
            gap: spacing.xs,
        },
        zoomButton: {
            width: spacing.xxl,
            height: spacing.xxl,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            boxShadow: `${shadow.sm.offsetX}px ${shadow.sm.offsetY}px ${shadow.sm.blur}px ${shadow.sm.spread}px ${shadow.sm.color}`,
        },
        // Mapa Leaflet del build web: misma caja que el mapa nativo.
        webMap: {
            height: spacing.xxl * 4,
            backgroundColor: colors.track,
            borderRadius: radius.md,
            overflow: 'hidden',
        },
        webReadOnly: {
            opacity: 0.6,
        },
    });
