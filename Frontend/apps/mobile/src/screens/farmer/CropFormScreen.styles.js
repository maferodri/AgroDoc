/**
 * Documento: estilos del alta de cultivo móvil.
 * Formulario con recuadro de ubicación, pie fijo y hoja del permiso.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ colors, spacing, radius, shadow }) =>
    StyleSheet.create({
        screen: {
            flex: 1,
            backgroundColor: colors.background,
        },
        content: {
            gap: spacing.lg,
            padding: spacing.lg,
            paddingBottom: spacing.xl,
        },
        field: {
            gap: spacing.xs,
        },
        locationCard: {
            gap: spacing.sm,
            padding: spacing.sm,
            borderRadius: radius.card,
            borderWidth: 1,
            borderColor: colors.borderSoft,
            backgroundColor: colors.surface,
            boxShadow: `${shadow.card.offsetX}px ${shadow.card.offsetY}px ${shadow.card.blur}px ${shadow.card.spread}px ${shadow.card.color}`,
        },
        footer: {
            gap: spacing.sm,
            paddingTop: spacing.md,
            paddingHorizontal: spacing.lg,
            borderTopWidth: 1,
            borderTopColor: colors.borderSoft,
            backgroundColor: colors.surface,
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
