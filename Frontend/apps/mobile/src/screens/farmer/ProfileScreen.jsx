/**
 * Documento: ajustes del agricultor (móvil).
 * Agrupa la información de la cuenta, los accesos de preferencia, la ayuda y
 * el cierre de sesión en secciones con jerarquía clara. El perfil se refresca
 * con `/users/me` al abrir la pantalla.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Constants from 'expo-constants';
import { useAuth, useCurrentUser, LogoutButton } from '@agrodoc/features';
import {
    Avatar,
    Divider,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { FadeView } from '../../components/FadeView/FadeView';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './ProfileScreen.styles';

/** Etiqueta legible para el rol que devuelve el backend. */
const ROLE_LABELS = {
    farmer: 'Agricultor',
    agronomist: 'Agrónomo',
    admin: 'Administrador',
};

/** Versión declarada en `app.json`, mostrada en Acerca de. */
const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

/**
 * Fila de ajustes. Si recibe `onPress` se comporta como navegación y muestra
 * la flecha; si no, es solo un dato de la cuenta.
 */
function SettingsRow({ icon, label, value, onPress }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    const content = (
        <>
            {icon ? (
                <Icon
                    name={icon}
                    size={theme.typography.fontSize.lg}
                    color={theme.colors.primary}
                />
            ) : null}
            <Text variant="body" style={styles.rowLabel}>
                {label}
            </Text>
            {value ? (
                <Text variant="caption" color="notselected">
                    {value}
                </Text>
            ) : null}
            {onPress ? (
                <Icon
                    name="arrowLeft"
                    size={theme.typography.fontSize.lg}
                    color={theme.colors.notselected}
                    style={styles.arrowRight}
                />
            ) : null}
        </>
    );

    if (!onPress) {
        return <View style={styles.row}>{content}</View>;
    }

    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
            {content}
        </Pressable>
    );
}

/**
 * @param {() => void} onBack Vuelve al inicio.
 * @param {(key: string) => void} [onNavigate] Cambia de sección desde la barra inferior.
 * @param {() => void} [onCapture] Abre la cámara.
 */
export default function ProfileScreen({ onBack, onNavigate, onCapture }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user } = useAuth();
    // Refresca el perfil al abrir la pantalla y detecta tokens vencidos.
    const { isError } = useCurrentUser();

    return (
        <View style={styles.screen}>
            <TopBar
                title="Ajustes"
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
            />

            <FadeView>
                <ScrollView contentContainerStyle={styles.content}>
                    <View style={styles.header}>
                        <Avatar name={user?.full_name} size="xl" variant="ring" />
                        <Text variant="title" color="primary" align="center">
                            {user?.full_name ?? 'Agricultor'}
                        </Text>
                        <Text variant="body" color="notselected" align="center">
                            {ROLE_LABELS[user?.role] ?? 'Usuario'}
                        </Text>
                    </View>

                    {isError ? (
                        <Text variant="caption" color="danger" align="center">
                            No se pudo actualizar tu perfil. Revisa tu conexión.
                        </Text>
                    ) : null}

                    {/* Cuenta: datos de solo lectura del usuario. */}
                    <View style={styles.section}>
                        <Text variant="label" color="notselected">
                            Cuenta
                        </Text>
                        <View style={styles.card}>
                            <SettingsRow
                                label="Correo"
                                value={user?.email ?? '—'}
                            />
                            <Divider />
                            <SettingsRow
                                label="Rol"
                                value={ROLE_LABELS[user?.role] ?? 'Usuario'}
                            />
                        </View>
                    </View>

                    {/* Preferencias: accesos a las secciones del agricultor. */}
                    <View style={styles.section}>
                        <Text variant="label" color="notselected">
                            Preferencias
                        </Text>
                        <View style={styles.card}>
                            <SettingsRow
                                icon="leaf"
                                label="Mis cultivos"
                                onPress={() => onNavigate?.('crops')}
                            />
                            <Divider />
                            <SettingsRow
                                icon="history"
                                label="Historial de diagnósticos"
                                onPress={() => onNavigate?.('history')}
                            />
                        </View>
                    </View>

                    {/* Ayuda: información de la aplicación. */}
                    <View style={styles.section}>
                        <Text variant="label" color="notselected">
                            Ayuda
                        </Text>
                        <View style={styles.card}>
                            <SettingsRow
                                icon="info"
                                label="Acerca de AgroDoc"
                                value={`v${APP_VERSION}`}
                            />
                        </View>
                    </View>

                    {/* Cerrar sesión: bloque separado y marcado como peligro. */}
                    <View style={styles.section}>
                        <Text variant="label" color="notselected">
                            Sesión
                        </Text>
                        <View style={styles.logout}>
                            <LogoutButton
                                label="Cerrar sesión"
                                variant="danger"
                            />
                        </View>
                    </View>
                </ScrollView>
            </FadeView>

            <BottomNav
                activeKey="settings"
                onSelect={onNavigate}
                onCapture={onCapture}
            />
        </View>
    );
}
