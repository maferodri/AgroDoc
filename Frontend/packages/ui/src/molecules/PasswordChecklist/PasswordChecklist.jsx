/**
 * Documento: molécula PasswordChecklist.
 * Muestra, en vivo, qué requisitos de la contraseña ya cumple el usuario.
 * Las reglas vienen de `@agrodoc/utils` para no duplicar la política.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { getPasswordChecks } from '@agrodoc/utils';
import { Icon } from '../../atoms/Icon/Icon';
import { Text } from '../../atoms/Text/Text';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './PasswordChecklist.styles';

/**
 * @param {string} [password] Contraseña actual que se evalúa.
 */
export function PasswordChecklist({ password = '', style, ...rest }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const checks = useMemo(() => getPasswordChecks(password), [password]);

    return (
        <View
            {...rest}
            accessibilityLabel="Requisitos de la contraseña"
            style={[styles.container, style]}
        >
            {checks.map(({ key, label, met }) => (
                <View key={key} style={styles.item}>
                    <Icon
                        name={met ? 'check' : 'close'}
                        size={theme.typography.fontSize.sm}
                        color={met ? theme.colors.primary : theme.colors.notselected}
                    />
                    <Text
                        variant="caption"
                        color={met ? 'primary' : 'notselected'}
                    >
                        {label}
                    </Text>
                </View>
            ))}
        </View>
    );
}
