/**
 * Documento: barra superior de la app móvil.
 * Muestra un título central y acciones a los lados (perfil, regreso). Solo se
 * usa en móvil; por eso vive en la app y no en @agrodoc/ui.
 * El título, los iconos y las acciones llegan por props según el contexto.
 */
import { useMemo } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Icon, Text, useTheme } from '@agrodoc/ui';
import { safeAreaTop } from '../../config/webLayout';
import { getStyles } from './TopBar.styles';

/**
 * Botón de icono de la barra. Se mantiene interno porque solo lo usa TopBar.
 *
 * @param {{icon: string, label: string, onPress?: () => void, disabled?: boolean}} action
 * @param {string} color Color del icono cuando la acción está habilitada.
 * @param {object} styles Estilos resueltos del tema.
 * @param {object} theme Tema activo.
 */
function TopBarAction({ action, color, styles, theme }) {
    const { icon, label, onPress, disabled = false } = action;

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ disabled }}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
            <Icon
                name={icon}
                size={theme.typography.fontSize.lg}
                color={disabled ? theme.colors.notselected : color}
            />
        </Pressable>
    );
}

/**
 * @param {string} title Texto central o título izquierdo de la barra.
 * @param {string} [subtitle] Contexto bajo el título; al aparecer, el título se alinea a la izquierda.
 * @param {'solid'|'transparent'} [variant] Fondo sólido o transparente sobre la cámara.
 * @param {{icon: string, label: string, onPress?: () => void, disabled?: boolean}} [leftAction] Acción izquierda (perfil o regreso).
 * @param {Array<{icon: string, label: string, onPress?: () => void, disabled?: boolean}>} [rightActions] Acciones derechas.
 */
export function TopBar({
    title,
    subtitle,
    variant = 'solid',
    leftAction,
    rightActions = [],
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const isTransparent = variant === 'transparent';
    const hasSubtitle = Boolean(subtitle);
    const iconColor = isTransparent
        ? theme.colors.textOnPrimary
        : theme.colors.primary;
    // En web se suma la safe area al padding; en nativo Expo ya respeta la status bar.
    const topInset =
        Platform.OS === 'web'
            ? `calc(${safeAreaTop} + ${theme.spacing.sm}px)`
            : undefined;

    return (
        <View
            {...rest}
            style={[
                styles.container,
                topInset != null && { paddingTop: topInset },
                isTransparent && styles.transparent,
                style,
            ]}
        >
            {hasSubtitle ? (
                <>
                    {leftAction ? (
                        <TopBarAction
                            action={leftAction}
                            color={iconColor}
                            styles={styles}
                            theme={theme}
                        />
                    ) : null}

                    <View style={styles.textBlock}>
                        <Text
                            variant="subtitle"
                            color={isTransparent ? 'textOnPrimary' : 'primary'}
                            numberOfLines={1}
                        >
                            {title}
                        </Text>
                        <Text
                            variant="caption"
                            color="notselected"
                            numberOfLines={1}
                        >
                            {subtitle}
                        </Text>
                    </View>

                    <View style={[styles.side, styles.sideRight]}>
                        {rightActions.map((action) => (
                            <TopBarAction
                                key={action.label}
                                action={action}
                                color={iconColor}
                                styles={styles}
                                theme={theme}
                            />
                        ))}
                    </View>
                </>
            ) : (
                <>
                    <View style={[styles.side, styles.sideLeft]}>
                        {leftAction ? (
                            <TopBarAction
                                action={leftAction}
                                color={iconColor}
                                styles={styles}
                                theme={theme}
                            />
                        ) : null}
                    </View>

                    <Text
                        variant="subtitle"
                        color={isTransparent ? 'textOnPrimary' : 'primary'}
                        align="center"
                        numberOfLines={1}
                        style={[
                            styles.title,
                            isTransparent && styles.transparentTitle,
                        ]}
                    >
                        {title}
                    </Text>

                    <View style={[styles.side, styles.sideRight]}>
                        {rightActions.map((action) => (
                            <TopBarAction
                                key={action.label}
                                action={action}
                                color={iconColor}
                                styles={styles}
                                theme={theme}
                            />
                        ))}
                    </View>
                </>
            )}
        </View>
    );
}
