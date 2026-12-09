/**
 * Documento: estilos de la página de cultivos web.
 * Encabezado de la página y lista de tarjetas; el marco (barra lateral y
 * barra superior) lo aporta `FarmerLayout`.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        pressed: {
            opacity: 0.7,
        },
        heading: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: spacing.lg,
        },
        headingText: {
            flex: 1,
            minWidth: 280,
            gap: spacing.xs,
        },
        list: {
            gap: spacing.lg,
        },
    });
