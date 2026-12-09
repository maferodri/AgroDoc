/**
 * Documento: perfil y ajustes básicos del agricultor (móvil).
 * Muestra los datos de `/users/me`, refresca el usuario en el store, permite
 * volver al inicio y cerrar sesión. Las secciones sin backend (cultivos,
 * historial, pagos) se marcan como próximamente.
 */
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useAuth, useCurrentUser, LogoutButton } from '@agrodoc/features';
import { Avatar, Divider, Text, useTheme } from '@agrodoc/ui';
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
                title="Perfil"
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

                    <View style={styles.card}>
                        <Text variant="label" color="notselected">
                            Correo
                        </Text>
                        <Text variant="body">{user?.email ?? '—'}</Text>
                    </View>

                    {isError ? (
                        <Text variant="caption" color="danger" align="center">
                            No se pudo actualizar tu perfil. Revisa tu conexión.
                        </Text>
                    ) : null}

                    <Divider />

                    <View style={styles.card}>
                        <Text variant="label" color="notselected">
                            Próximamente
                        </Text>
                        <Text variant="caption" color="notselected">
                            Cultivos, historial, consultas y pagos estarán aquí
                            cuando el servicio esté disponible.
                        </Text>
                    </View>

                    <LogoutButton label="Cerrar sesión" variant="danger" />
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
