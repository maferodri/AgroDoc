/**
 * Documento: panel del agrónomo (web).
 * La sección activa la decide la barra lateral (`/agronomo/bandeja`,
 * `/agronomo/historial` y `/agronomo/perfil`, esta última desde el avatar).
 * Compone la bandeja de consultas, el detalle con la conversación y los
 * tratamientos, el historial de casos resueltos y el perfil. Toda la lógica de
 * datos vive en @agrodoc/features; aquí solo hay el orden y la página.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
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
import { ROUTES } from '../../router/routes';
import { getStyles } from './AgronomistLobby.styles';

/** Filas por página del historial. */
const HISTORY_PAGE_SIZE = 10;

/** Ordena en cliente (el backend ya ordena; sirve para el cambio inmediato). */
function orderConsultations(consultations, sort) {
    return sort === 'urgency' ? byUrgency(consultations) : byOldest(consultations);
}

export default function AgronomistLobby() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { id } = useParams();

    const [sort, setSort] = useState('oldest');

    // La barra lateral decide la sección; `id` abre una consulta de la bandeja.
    const view = pathname.startsWith(ROUTES.agronomistProfile)
        ? 'profile'
        : pathname.startsWith(ROUTES.agronomistHistory)
          ? 'history'
          : 'inbox';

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

    if (view === 'profile') {
        return (
            <View style={styles.profileSection}>
                <Text variant="title">Mi perfil</Text>
                {profileQuery.isLoading ? (
                    <Text color="notselected">Cargando perfil…</Text>
                ) : profileQuery.isError ? (
                    <Text color="danger">No se pudo cargar el perfil.</Text>
                ) : (
                    <AgronomistProfile
                        account={profileQuery.data}
                        profile={profileQuery.data?.profile}
                        canEdit
                        saving={updateProfile.isPending}
                        error={updateProfile.error?.message}
                        onSave={(changes) => updateProfile.mutate(changes)}
                    />
                )}
            </View>
        );
    }

    if (view === 'history') {
        return (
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
                        onSelect={(consultationId) =>
                            navigate(
                                `${ROUTES.agronomistInbox}/${consultationId}`
                            )
                        }
                    />
                ) : null}
            </View>
        );
    }

    // Bandeja con detalle: la consulta de la URL ocupa el cuerpo.
    if (id) {
        return <ConsultationPanel id={id} />;
    }

    return (
        <ConsultationInbox
            consultations={inbox}
            sort={sort}
            onSortChange={setSort}
            onSelect={(consultationId) =>
                navigate(`${ROUTES.agronomistInbox}/${consultationId}`)
            }
            loading={inboxQuery.isLoading}
            error={inboxQuery.isError}
        />
    );
}

/**
 * Detalle de una consulta conectado al backend: trae el detalle, la conversación,
 * el cultivo y el catálogo de plagas, y envía mensajes y la resolución.
 */
function ConsultationPanel({ id }) {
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
            <View style={styles.historySection}>
                <Text color="notselected">Cargando consulta…</Text>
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
        />
    );
}
