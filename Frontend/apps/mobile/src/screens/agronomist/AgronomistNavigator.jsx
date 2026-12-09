/**
 * Documento: navegador del agrónomo (móvil).
 * Compone bandeja, historial, perfil y detalle. La barra inferior cambia de
 * sección, el icono de perfil de la barra superior abre el perfil y el detalle
 * se abre al tocar una consulta o una notificación push (también al arrancar).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useAuth, useLogout } from '@agrodoc/features';
import { ConfirmDialog, useTheme } from '@agrodoc/ui';
import { BottomNav } from '../../components/BottomNav';
import { FadeView } from '../../components/FadeView/FadeView';
import { TopBar } from '../../components/TopBar';
import {
    subscribeToNotificationTaps,
    usePushNotifications,
} from '../../notifications';
import { getStyles } from './agronomistStyles';
import ConsultDetailScreen from './ConsultDetailScreen';
import HistoryScreen from './HistoryScreen';
import InboxScreen from './InboxScreen';
import ProfileScreen from './ProfileScreen';

/** Secciones de la barra inferior y el título de la barra superior. */
const SECTIONS = [
    { key: 'inbox', icon: 'chat', label: 'Consultas', title: 'Consultas' },
    { key: 'history', icon: 'history', label: 'Historial', title: 'Historial' },
];

export default function AgronomistNavigator() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const logout = useLogout();
    const { user } = useAuth();
    const [view, setView] = useState('inbox');
    // Sección desde la que se abrió el perfil, para regresar a ella.
    const [profileReturn, setProfileReturn] = useState('inbox');
    const [selectedId, setSelectedId] = useState(null);
    const [confirmLogout, setConfirmLogout] = useState(false);

    // Token de push: se registra con la sesión y se borra en useLogout.
    usePushNotifications();

    // Una notificación tocada abre el detalle, incluso en el arranque en frío.
    useEffect(
        () =>
            subscribeToNotificationTaps((consultationId) => {
                setSelectedId(consultationId);
                setView('inbox');
            }),
        []
    );

    const handleBack = useCallback(() => setSelectedId(null), []);

    if (selectedId) {
        return (
            <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                <FadeView key={selectedId}>
                    <ConsultDetailScreen id={selectedId} onBack={handleBack} />
                </FadeView>
            </View>
        );
    }

    const isProfile = view === 'profile';
    const section = SECTIONS.find((item) => item.key === view);
    const firstName = user?.full_name?.trim().split(' ')[0];
    const context = firstName ? `Hola, ${firstName} · Agrónomo` : 'Agrónomo';

    return (
        <View style={styles.screen}>
            <TopBar
                title={isProfile ? 'Perfil' : section.title}
                subtitle={isProfile ? undefined : context}
                leftAction={
                    isProfile
                        ? {
                              icon: 'chevronLeft',
                              label: 'Regresar',
                              onPress: () => setView(profileReturn),
                          }
                        : undefined
                }
                rightActions={[
                    ...(isProfile
                        ? []
                        : [
                              {
                                  icon: 'person',
                                  label: 'Mi perfil',
                                  onPress: () => {
                                      setProfileReturn(view);
                                      setView('profile');
                                  },
                              },
                          ]),
                    {
                        icon: 'door',
                        label: 'Cerrar sesión',
                        onPress: () => setConfirmLogout(true),
                    },
                ]}
            />

            <FadeView key={view} style={styles.body}>
                {isProfile ? (
                    <ProfileScreen />
                ) : view === 'history' ? (
                    <HistoryScreen onSelect={setSelectedId} />
                ) : (
                    <InboxScreen onSelect={setSelectedId} />
                )}
            </FadeView>

            <BottomNav
                activeKey={view}
                items={SECTIONS.map(({ key, icon, label }) => ({
                    key,
                    icon,
                    label,
                }))}
                showCapture={false}
                onSelect={setView}
            />

            <ConfirmDialog
                visible={confirmLogout}
                title="Cerrar sesión"
                message="¿Seguro que quieres salir de tu cuenta?"
                confirmLabel="Cerrar sesión"
                destructive
                loading={logout.isPending}
                onConfirm={() =>
                    logout.mutate(undefined, {
                        onSettled: () => setConfirmLogout(false),
                    })
                }
                onCancel={() => setConfirmLogout(false)}
            />
        </View>
    );
}
