/**
 * Documento: estilos de la hoja de éxito del cultivo móvil.
 * Panel provisto por BottomSheet; aquí solo vive el icono de confirmación.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        sheetIcon: {
            alignSelf: 'center',
            width: spacing.xxl * 2,
            height: spacing.xxl * 2,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.full,
            backgroundColor: colors.primary,
        },
    });
