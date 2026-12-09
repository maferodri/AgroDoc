/**
 * Documento: estilos de las vistas del agrónomo (bandeja, detalle, historial y
 * perfil). El marco (barra lateral y barra superior) lo aporta `PanelLayout`.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        historySection: {
            padding: spacing.lg,
            gap: spacing.md,
        },
        profileSection: {
            padding: spacing.lg,
            gap: spacing.md,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
        },
    });
