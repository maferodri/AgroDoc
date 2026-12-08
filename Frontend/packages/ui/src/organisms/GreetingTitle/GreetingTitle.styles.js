/**
 * Documento: estilos del organismo GreetingTitle.
 * Saludo discreto y nombre del agricultor como texto protagonista.
 */
import { StyleSheet } from 'react-native';

export const getStyles = ({ spacing, typography }) =>
    StyleSheet.create({
        container: {
            alignSelf: 'stretch',
            gap: spacing.xs,
        },
        greeting: {
            fontWeight: typography.fontWeight.regular,
        },
        name: {
            fontSize: typography.title.fontSize,
            fontWeight: typography.title.fontWeight,
            lineHeight: Math.round(
                typography.title.fontSize * typography.lineHeight.tight
            ),
        },
    });
