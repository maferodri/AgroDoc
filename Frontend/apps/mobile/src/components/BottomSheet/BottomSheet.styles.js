/**
 * Documento: estilos de la hoja inferior.
 * Velo semitransparente del tema y panel con esquinas superiores redondeadas.
 */
import { Platform, StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        backdrop: {
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: colors.overlay,
        },
        outside: {
            ...StyleSheet.absoluteFillObject,
        },
        sheet: {
            gap: spacing.md,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            // En web se suma la safe area inferior al padding; en nativo basta
            // con el espaciado del tema.
            paddingBottom:
                Platform.OS === 'web'
                    ? 'calc(24px + env(safe-area-inset-bottom))'
                    : spacing.lg,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.modal.offsetX}px ${shadow.modal.offsetY}px ${shadow.modal.blur}px ${shadow.modal.spread}px ${shadow.modal.color}`,
        },
        grabber: {
            alignSelf: 'center',
            width: spacing.xxl,
            height: spacing.xxs,
            marginBottom: spacing.xs,
            borderRadius: radius.full,
            backgroundColor: colors.borderSoft,
        },
    });
