/**
 * Documento: navegador del agrónomo (móvil).
 * Compone bandeja, historial y detalle, registra notificaciones push y abre la
 * consulta de una notificación tocada (también al arrancar la app).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLogout } from '@agrodoc/features';
import { ConfirmDialog, Text, useTheme } from '@agrodoc/ui';
import { TopBar } from '../../components/TopBar';
import {
    subscribeToNotificationTaps,
    usePushNotifications,
} from '../../notifications';
import { getStyles } from './agronomistStyles';
import ConsultDetailScreen from './ConsultDetailScreen';
import HistoryScreen from './HistoryScreen';
import InboxScreen from './InboxScreen';

const TABS = [
    ['inbox', 'Bandeja'],
    ['history', 'Historial'],
];

export default function AgronomistNavigator() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const logout = useLogout();
    const [tab, setTab] = useState('inbox');
    const [selectedId, setSelectedId] = useState(null);
    const [confirmLogout, setConfirmLogout] = useState(false);

    // Token de push: se registra con la sesión y se borra en useLogout.
    usePushNotifications();

    // Una notificación tocada abre el detalle, incluso en el arranque en frío.
    useEffect(
        () =>
            subscribeToNotificationTaps((consultationId) => {
                setSelectedId(consultationId);
                setTab('inbox');
            }),
        []
    );

    const handleBack = useCallback(() => setSelectedId(null), []);

    if (selectedId) {
        return <ConsultDetailScreen id={selectedId} onBack={handleBack} />;
    }

    return (
        <View style={styles.screen}>
            <TopBar
                title="Panel del agrónomo"
                rightActions={[
                    {
                        icon: 'door',
                        label: 'Cerrar sesión',
                        onPress: () => setConfirmLogout(true),
                    },
                ]}
            />

            <View accessibilityRole="tablist" style={styles.tabs}>
                {TABS.map(([key, label]) => {
                    const active = tab === key;

                    return (
                        <Pressable
                            key={key}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            onPress={() => setTab(key)}
                            style={[styles.tab, active && styles.tabActive]}
                        >
                            <Text
                                variant="caption"
                                color={active ? 'textOnPrimary' : 'text'}
                            >
                                {label}
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {tab === 'history' ? (
                <HistoryScreen onSelect={setSelectedId} />
            ) : (
                <InboxScreen onSelect={setSelectedId} />
            )}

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
