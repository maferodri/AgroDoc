/**
 * Documento: estilos de la molécula PasswordChecklist.
 * Acomoda los requisitos en filas que se envuelven para ocupar poco alto.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing }) =>
    StyleSheet.create({
        container: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: spacing.sm,
            rowGap: spacing.xs,
        },
        item: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.xs,
        },
    });
