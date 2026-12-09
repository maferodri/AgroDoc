/**
 * Documento: barra lateral de los portales web.
 * Solo se usa en la app web; por eso vive en la app y no en @agrodoc/ui.
 * La variante define la marca y las secciones; el estado y las acciones
 * llegan por props.
 */
import { useMemo } from 'react';
import { Image, View } from 'react-native';
import { AGRODOC_LOGO, Button, NavItem, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './SidebarNav.styles';

/** Secciones y portal de cada variante de la barra. */
const SIDEBAR_VARIANTS = {
    farmer: {
        portal: 'Portal Agricultor',
        defaultActiveKey: 'queries',
        showPremium: true,
        navItems: [
            { key: 'home', icon: 'home', label: 'Inicio' },
            { key: 'crops', icon: 'leaf', label: 'Cultivos' },
            { key: 'history', icon: 'history', label: 'Historial' },
            { key: 'queries', icon: 'chat', label: 'Consultas' },
            { key: 'payments', icon: 'card', label: 'Pagos' },
        ],
    },
    admin: {
        portal: 'Portal Administrador',
        defaultActiveKey: 'users',
        showPremium: false,
        navItems: [
            { key: 'dashboard', icon: 'grid', label: 'Panel de Control' },
            { key: 'users', icon: 'person', label: 'Usuarios' },
            {
                key: 'subscriptions',
                icon: 'subscriptions',
                label: 'Suscripciones',
            },
        ],
    },
    agronomist: {
        portal: 'Portal Agrónomo',
        defaultActiveKey: 'inbox',
        showPremium: false,
        navItems: [
            { key: 'inbox', icon: 'chat', label: 'Consultas' },
            { key: 'history', icon: 'history', label: 'Historial' },
        ],
    },
};

/** Acciones de cuenta ancladas al pie de la barra. */
const FOOTER_ITEMS = [
    { key: 'settings', icon: 'settings', label: 'Ajustes' },
];

/**
 * @param {'farmer'|'admin'|'agronomist'} [variant] Portal que se muestra.
 * @param {string} [activeKey] Sección seleccionada.
 * @param {string[]} [disabledKeys] Claves de secciones y acciones bloqueadas.
 * @param {(key: string) => void} [onSelect] Cambia la sección activa.
 * @param {() => void} [onPremium] Abre la suscripción premium.
 * @param {() => void} [onLogout] Cierra la sesión; siempre está habilitado.
 */
export function SidebarNav({
    variant = 'farmer',
    activeKey,
    disabledKeys = [],
    onSelect,
    onPremium,
    onLogout,
    style,
    ...rest
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const config = SIDEBAR_VARIANTS[variant] ?? SIDEBAR_VARIANTS.farmer;
    const currentKey = activeKey ?? config.defaultActiveKey;

    return (
        <View {...rest} style={[styles.container, style]}>
            <View style={styles.top}>
                <View style={styles.brand}>
                    <View style={styles.brandRow}>
                        <Image
                            source={AGRODOC_LOGO}
                            style={styles.logo}
                            resizeMode="contain"
                            accessibilityLabel="Logotipo de AgroDoc"
                        />
                        <View style={styles.brandText}>
                            <Text variant="subtitle">AGRODOC</Text>
                            <Text variant="caption" color="notselected">
                                {config.portal}
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={styles.nav}>
                    {config.navItems.map((item) => (
                        <NavItem
                            key={item.key}
                            icon={item.icon}
                            label={item.label}
                            selected={currentKey === item.key}
                            disabled={disabledKeys.includes(item.key)}
                            onPress={() => onSelect?.(item.key)}
                        />
                    ))}
                </View>
            </View>

            <View style={styles.footer}>
                {config.showPremium ? (
                    <Button
                        title="SUSCRIPCIÓN PREMIUM"
                        variant="secondary"
                        fullWidth
                        disabled={disabledKeys.includes('premium')}
                        onPress={onPremium}
                    />
                ) : null}

                {FOOTER_ITEMS.map((item) => (
                    <NavItem
                        key={item.key}
                        icon={item.icon}
                        label={item.label}
                        selected={currentKey === item.key}
                        disabled={disabledKeys.includes(item.key)}
                        onPress={() => onSelect?.(item.key)}
                    />
                ))}

                {/* Cerrar sesión nunca se bloquea: es la salida de cualquier portal. */}
                <NavItem
                    icon="door"
                    label="Cerrar Sesión"
                    onPress={onLogout}
                />
            </View>
        </View>
    );
}
