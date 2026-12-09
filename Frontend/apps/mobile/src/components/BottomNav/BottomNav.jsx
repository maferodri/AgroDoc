/**
 * Documento: barra de navegación inferior del móvil.
 * Muestra las secciones del rol; el agricultor añade la acción de fotografía
 * flotando sobre el centro. Solo se usa en la app móvil; por eso vive en la
 * app y no en @agrodoc/ui.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { NavItem, useTheme } from '@agrodoc/ui';
import { NavAction } from '../NavAction/NavAction';
import { safeAreaBottom } from '../../config/webLayout';
import { getStyles } from './BottomNav.styles';

/** Secciones por defecto del portal del agricultor. */
const NAV_ITEMS = [
    { key: 'home', icon: 'home', label: 'Inicio', disabled: false },
    { key: 'crops', icon: 'leaf', label: 'Cultivos', disabled: false },
    { key: 'history', icon: 'history', label: 'Historial', disabled: false },
    { key: 'settings', icon: 'settings', label: 'Ajustes', disabled: false },
];

/**
 * @param {string} [activeKey] Sección seleccionada.
 * @param {Array<{key: string, icon: string, label: string, disabled?: boolean}>} [items] Secciones de la barra.
 * @param {boolean} [showCapture] Muestra la acción central de cámara.
 * @param {(key: string) => void} [onSelect] Cambia la sección activa.
 * @param {() => void} [onCapture] Abre la cámara.
 * @param {boolean} [captureDisabled] Bloquea la acción de fotografía.
 */
export function BottomNav({
    activeKey = 'home',
    items = NAV_ITEMS,
    showCapture = true,
    onSelect,
    onCapture,
    captureDisabled = false,
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    // Con cámara, la mitad izquierda y la derecha dejan libre el centro.
    const splitAt = Math.ceil(items.length / 2);

    const renderItem = (item) => (
        <NavItem
            key={item.key}
            variant="mobile"
            icon={item.icon}
            label={item.label}
            // La sección activa se muestra habilitada aunque siga sin destino.
            disabled={item.disabled && activeKey !== item.key}
            selected={activeKey === item.key}
            onPress={() => onSelect?.(item.key)}
            style={styles.item}
        />
    );

    return (
        <View
            {...rest}
            style={[styles.container, { paddingBottom: safeAreaBottom }, style]}
        >
            {items.slice(0, splitAt).map(renderItem)}
            {showCapture ? <View style={styles.spacer} /> : null}
            {items.slice(splitAt).map(renderItem)}
            {showCapture ? (
                <View style={styles.action} pointerEvents="box-none">
                    <NavAction disabled={captureDisabled} onPress={onCapture} />
                </View>
            ) : null}
        </View>
    );
}
