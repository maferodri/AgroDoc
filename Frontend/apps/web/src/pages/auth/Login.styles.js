/**
 * Documento: estilos de la pantalla de inicio de sesión web.
 * Centra la tarjeta de LoginForm sobre el fondo fotográfico y define el ancho
 * máximo de lectura del formulario. El botón de regreso a la landing queda
 * anclado arriba a la izquierda, sobre el fondo.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius }) =>
    StyleSheet.create({
        root: {
            flex: 1,
            minHeight: '100vh',
            width: '100%',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: spacing.xxl,
            paddingHorizontal: spacing.screenPadding,
        },
        background: {
            ...StyleSheet.absoluteFillObject,
        },
        backButton: {
            position: 'absolute',
            top: spacing.lg,
            left: spacing.screenPadding,
            zIndex: 2,
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs / 2,
            paddingVertical: spacing.xs,
            paddingHorizontal: spacing.sm,
            borderRadius: radius.full,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.borderSoft,
        },
        backPressed: {
            opacity: 0.75,
        },
        content: {
            width: '100%',
            maxWidth: 480,
        },
    });
