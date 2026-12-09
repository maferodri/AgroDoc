/**
 * Documento: estilos de la hoja de éxito del cultivo móvil.
 * Fondo oscuro y tarjeta inferior con el icono de confirmación.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        backdrop: {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0, 0, 0, 0.45)',
        },
        sheet: {
            gap: spacing.md,
            padding: spacing.lg,
            borderTopLeftRadius: radius.xl,
            borderTopRightRadius: radius.xl,
            backgroundColor: colors.background,
        },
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
