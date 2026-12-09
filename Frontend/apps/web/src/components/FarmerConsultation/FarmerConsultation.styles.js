/**
 * Documento: estilos del seguimiento de consulta del agricultor web.
 * Tarjeta con cabecera de estado, burbujas de conversación y respuesta.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, typography }) =>
    StyleSheet.create({
        section: {
            gap: spacing.sm,
            padding: spacing.lg,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
        },
        header: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: spacing.sm,
        },
        headerTitle: {
            flex: 1,
        },
        messages: {
            gap: spacing.sm,
        },
        message: {
            gap: spacing.xs / 2,
            padding: spacing.sm,
            borderRadius: radius.md,
            maxWidth: '85%',
        },
        messageMine: {
            alignSelf: 'flex-end',
            backgroundColor: colors.successSoft,
        },
        messageTheirs: {
            alignSelf: 'flex-start',
            backgroundColor: colors.background,
        },
        reply: {
            gap: spacing.sm,
        },
        textarea: {
            minHeight: 88,
            padding: spacing.sm,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.background,
            color: colors.text,
            fontFamily: typography.fontFamily?.primary,
            fontSize: typography.body?.fontSize ?? 16,
            resize: 'vertical',
        },
    });
