/**
 * Documento: panel del agrónomo (web).
 * Compone la bandeja de consultas, el detalle con la conversación y los
 * tratamientos, el historial de casos resueltos y la tarjeta del perfil.
 * Toda la lógica de datos vive en @agrodoc/features; aquí solo hay estado
 * visual (pestaña, consulta seleccionada, orden y página del historial).
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import {
    byOldest,
    byUrgency,
    pendingConsultations,
    useAgronomistProfile,
    useAuth,
    useConsultationDetail,
    useConsultationMessages,
    useConsultations,
    useCrop,
    usePests,
    useSendMessage,
    useUpdateAgronomistProfile,
    useUpdateConsultation,
} from '@agrodoc/features';
import { Text, useTheme } from '@agrodoc/ui';
import { AgronomistProfile } from '../../components/AgronomistProfile';
import { ConsultationDetail } from '../../components/ConsultationDetail';
import { ConsultationInbox } from '../../components/ConsultationInbox';
import { ConsultationsHistory } from '../../components/ConsultationsHistory';
import { getStyles } from './AgronomistLobby.styles';

/** Pestañas del panel: bandeja, historial y perfil. */
const TABS = [
    ['inbox', 'Bandeja'],
    ['history', 'Historial'],
    ['profile', 'Mi perfil'],
];

/** Filas por página del historial. */
const HISTORY_PAGE_SIZE = 10;

/** Ordena en cliente (el backend ya ordena; sirve para el cambio inmediato). */
function orderConsultations(consultations, sort) {
    return sort === 'urgency' ? byUrgency(consultations) : byOldest(consultations);
}

export default function AgronomistLobby() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user } = useAuth();

    const [tab, setTab] = useState('inbox');
    const [sort, setSort] = useState('oldest');
    const [selectedId, setSelectedId] = useState(null);

    // Bandeja: solo consultas abiertas o asignadas (HU1).
    const inboxQuery = useConsultations({ sort });
    const inbox = orderConsultations(
        pendingConsultations(inboxQuery.data ?? []),
        sort
    );

    // Historial: casos cerrados del agrónomo, paginados (HU3).
    const historyQuery = useConsultations({ status: 'closed', sort: 'oldest' });
    const history = [...(historyQuery.data ?? [])].reverse();

    const profileQuery = useAgronomistProfile();
    const updateProfile = useUpdateAgronomistProfile();

    if (tab === 'profile') {
        return (
            <View style={styles.screen}>
                <Header theme={theme} user={user} tab={tab} onTabChange={setTab} />
                <View style={styles.profileSection}>
                    <AgronomistProfile
                        account={profileQuery.data}
                        profile={profileQuery.data?.profile}
                        loading={profileQuery.isLoading}
                        canEdit
                        saving={updateProfile.isPending}
                        error={updateProfile.error?.message}
                        onSave={(changes) => updateProfile.mutate(changes)}
                    />
                </View>
            </View>
        );
    }

    if (tab === 'history') {
        return (
            <View style={styles.screen}>
                <Header theme={theme} user={user} tab={tab} onTabChange={setTab} />
                <View style={styles.historySection}>
                    <Text variant="title">Historial de consultas</Text>

                    {historyQuery.isLoading ? (
                        <Text color="notselected">Cargando historial…</Text>
                    ) : null}

                    {historyQuery.isError ? (
                        <Text color="danger">No se pudo cargar el historial.</Text>
                    ) : null}

                    {historyQuery.isSuccess ? (
                        <ConsultationsHistory
                            consultations={history}
                            pageSize={HISTORY_PAGE_SIZE}
                            onSelect={(id) => {
                                setSelectedId(id);
                                setTab('inbox');
                            }}
                        />
                    ) : null}
                </View>
            </View>
        );
    }

    // Bandeja con detalle: si hay una consulta seleccionada, se muestra su panel.
    if (selectedId) {
        return (
            <View style={styles.screen}>
                <Header theme={theme} user={user} tab={tab} onTabChange={setTab} />
                <ConsultationPanel
                    id={selectedId}
                    onBack={() => setSelectedId(null)}
                />
            </View>
        );
    }

    return (
        <View style={styles.screen}>
            <Header theme={theme} user={user} tab={tab} onTabChange={setTab} />
            <View style={styles.body}>
                <ConsultationInbox
                    consultations={inbox}
                    sort={sort}
                    onSortChange={setSort}
                    selectedId={selectedId}
                    onSelect={setSelectedId}
                    loading={inboxQuery.isLoading}
                    error={inboxQuery.isError}
                />
            </View>
        </View>
    );
}

/** Encabezado con el nombre del agrónomo y las pestañas del panel. */
function Header({ theme, user, tab, onTabChange }) {
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View style={styles.header}>
            <View style={styles.headerText}>
                <Text variant="title">Panel del agrónomo</Text>
                <Text variant="body" color="notselected">
                    {user?.full_name ?? 'Agrónomo'}
                </Text>
            </View>

            <View accessibilityRole="tablist" style={styles.tabs}>
                {TABS.map(([key, label]) => {
                    const active = tab === key;

                    return (
                        <Text
                            key={key}
                            variant="caption"
                            color={active ? 'textOnPrimary' : 'text'}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            onPress={() => onTabChange(key)}
                            style={[styles.tab, active && styles.tabActive]}
                        >
                            {label}
                        </Text>
                    );
                })}
            </View>
        </View>
    );
}

/**
 * Detalle de una consulta conectado al backend: trae el detalle, la conversación,
 * el cultivo y el catálogo de plagas, y envía mensajes y la resolución.
 */
function ConsultationPanel({ id, onBack }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user } = useAuth();

    const detailQuery = useConsultationDetail({ id });
    const messagesQuery = useConsultationMessages({ id });
    const pestsQuery = usePests();
    const cropQuery = useCrop({ id: detailQuery.data?.diagnosis?.crop_id });
    const sendMessage = useSendMessage();
    const resolve = useUpdateConsultation();
    const [verifiedLabel, setVerifiedLabel] = useState(null);
    const [modelWasCorrect, setModelWasCorrect] = useState(null);

    const consultation = detailQuery.data;

    if (detailQuery.isLoading || !consultation) {
        return (
            <View style={styles.body}>
                <View style={styles.backLink}>
                    <Text
                        variant="link"
                        color="primary"
                        accessibilityRole="button"
                        onPress={onBack}
                    >
                        ← Volver a la bandeja
                    </Text>
                </View>
                <View style={styles.historySection}>
                    <Text color="notselected">Cargando consulta…</Text>
                </View>
            </View>
        );
    }

    const sendError =
        sendMessage.error?.message || resolve.error?.message || undefined;

    return (
        <ConsultationDetail
            consultation={consultation}
            crop={cropQuery.data}
            messages={messagesQuery.data ?? []}
            authorName={consultation.requester_name ?? 'Agricultor'}
            agronomistName={`${user?.full_name ?? 'Tú'} (agrónomo)`}
            pestOptions={pestsQuery.data ?? []}
            loading={messagesQuery.isLoading || pestsQuery.isLoading}
            sending={sendMessage.isPending}
            resolving={resolve.isPending}
            error={sendError}
            onVerifiedLabelChange={setVerifiedLabel}
            onModelCorrectChange={setModelWasCorrect}
            onSend={(body) => sendMessage.mutate({ id, body })}
            onResolve={() =>
                resolve.mutate({
                    id,
                    // Sin etiqueta elegida se confirma la del modelo.
                    verifiedLabel:
                        verifiedLabel ??
                        consultation.verified_label ??
                        consultation.model_label,
                    modelWasCorrect:
                        modelWasCorrect ?? consultation.model_was_correct ?? true,
                })
            }
            onBack={onBack}
        />
    );
}
