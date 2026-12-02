/**
 * Documento: estilos del átomo OptionsButton.
 * Área táctil compacta y circular para el icono de tres puntos.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing, radius }) =>
    StyleSheet.create({
        container: {
            alignItems: 'center',
            justifyContent: 'center',
            padding: spacing.xs,
            borderRadius: radius.full,
        },
        pressed: {
            opacity: 0.85,
        },
        disabled: {
            opacity: 0.4,
        },
    });
