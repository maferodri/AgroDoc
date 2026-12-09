/**
 * Documento: detalle de una consulta (móvil).
 * Muestra foto, tratamientos, datos del cultivo y la conversación, y permite
 * responder, verificar la etiqueta y marcar el caso como resuelto.
 */
import { useMemo, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import {
    CONSULTATION_STATUS,
    confidencePercent,
    humanizeLabel,
    useConsultationDetail,
    useConsultationMessages,
    usePests,
    useSendMessage,
    useUpdateConsultation,
    useAuth,
} from '@agrodoc/features';
import {
    Badge,
    Button,
    ConfidenceBar,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './agronomistStyles';
import { consultationImageUri, formatDate } from './agronomistUtils';
import { safeAreaBottom } from '../../config/webLayout';

const PRIORITY_COLOR = {
    alta: 'danger',
    media: 'warning',
    baja: 'notselected',
};

/**
 * @param {string} id Consulta a abrir.
 * @param {() => void} onBack Vuelve a la bandeja/historial.
 */
export default function ConsultDetailScreen({ id, onBack }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const { user } = useAuth();

    const detailQuery = useConsultationDetail({ id });
    const messagesQuery = useConsultationMessages({ id });
    const pestsQuery = usePests();
    const sendMessage = useSendMessage();
    const resolve = useUpdateConsultation();

    const [draft, setDraft] = useState('');
    const [verifiedLabel, setVerifiedLabel] = useState(null);
    const [modelWasCorrect, setModelWasCorrect] = useState(null);

    const consultation = detailQuery.data;
    const trimmedDraft = draft.trim();

    if (detailQuery.isLoading || !consultation) {
        return (
            <View style={styles.screen}>
                <TopBar
                    title="Consulta"
                    leftAction={{
                        icon: 'chevronLeft',
                        label: 'Regresar',
                        onPress: onBack,
                    }}
                />
                <View style={styles.content}>
                    <Text color="notselected">Cargando consulta…</Text>
                </View>
            </View>
        );
    }

    const treatments = consultation.diagnosis?.treatments ?? [];
    const cropRows = consultation.crop
        ? [
              ['Tipo de cultivo', consultation.crop.crop_type],
              ['Lote', consultation.crop.lot],
          ]
        : null;
    const messages = messagesQuery.data ?? [];
    const pestOptions = pestsQuery.data ?? [];
    const status = CONSULTATION_STATUS[consultation.status] ?? {
        label: consultation.status,
        variant: 'inactive',
    };
    const isClosed =
        consultation.status === 'closed' ||
        consultation.status === 'cancelled';
    // El backend exige al menos una respuesta del agrónomo antes de cerrar.
    const hasReply =
        consultation.status === 'answered' ||
        consultation.status === 'closed' ||
        messages.some((message) => message.author_role === 'agronomist');
    const canResolve =
        !isClosed && hasReply && (verifiedLabel != null || modelWasCorrect != null);
    const error = sendMessage.error?.message || resolve.error?.message;

    const handleSend = () => {
        if (!trimmedDraft) {
            return;
        }

        sendMessage.mutate({ id, body: trimmedDraft });
        setDraft('');
    };

    return (
        <View style={styles.screen}>
            <TopBar
                title={humanizeLabel(consultation.model_label)}
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
            />

            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.headerRow}>
                    <View style={styles.headerText}>
                        <Text variant="caption" color="notselected">
                            Diagnóstico automático ·{' '}
                            {formatDate(consultation.created_at)}
                        </Text>
                        <Text variant="title" color="primary">
                            {confidencePercent(consultation.model_confidence)}
                        </Text>
                    </View>
                    <Badge variant={status.variant}>{status.label}</Badge>
                </View>

                <View style={styles.section}>
                    <Image
                        source={{
                            uri: consultationImageUri(
                                consultation.image_path
                            ),
                        }}
                        style={styles.imageLarge}
                        resizeMode="cover"
                        accessibilityLabel="Foto del cultivo"
                    />
                    <ConfidenceBar
                        value={Number(consultation.model_confidence) * 100}
                        label="Confianza del modelo"
                        showHint={false}
                    />
                </View>

                <View style={styles.section}>
                    <Text variant="subtitle">Tratamientos sugeridos</Text>

                    {!treatments.length ? (
                        <Text color="notselected">
                            El catálogo no tiene tratamientos para esta
                            etiqueta.
                        </Text>
                    ) : null}

                    {treatments.map((treatment) => (
                        <View
                            key={treatment.id ?? treatment.title}
                            style={styles.treatment}
                        >
                            <View style={styles.treatmentHeader}>
                                <Text variant="body">
                                    {treatment.title}
                                </Text>
                                <Text
                                    variant="caption"
                                    color={
                                        PRIORITY_COLOR[treatment.priority] ??
                                        'notselected'
                                    }
                                >
                                    Prioridad {treatment.priority}
                                </Text>
                            </View>
                            <Text variant="caption" color="notselected">
                                {treatment.treatment_type}
                                {treatment.dose ? ` · ${treatment.dose}` : ''}
                            </Text>
                            <Text variant="body">
                                {treatment.recommendation}
                            </Text>
                        </View>
                    ))}
                </View>

                <View style={styles.section}>
                    <Text variant="subtitle">Datos del cultivo</Text>

                    {!cropRows ? (
                        <Text color="notselected">Sin datos del cultivo.</Text>
                    ) : (
                        <View style={styles.dataGrid}>
                            {cropRows.map(([label, value]) => (
                                <View key={label} style={styles.dataItem}>
                                    <Text
                                        variant="caption"
                                        color="notselected"
                                    >
                                        {label}
                                    </Text>
                                    <Text variant="body">{value}</Text>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.section}>
                    <Text variant="subtitle">Conversación</Text>

                    {messages.length === 0 ? (
                        <Text color="notselected">
                            Aún no hay mensajes. Envía la primera respuesta.
                        </Text>
                    ) : null}

                    {messages.map((message) => {
                        const mine = message.author_role === 'agronomist';

                        return (
                            <View
                                key={message.id}
                                style={[
                                    styles.message,
                                    mine
                                        ? styles.messageMine
                                        : styles.messageTheirs,
                                ]}
                            >
                                <Text
                                    variant="caption"
                                    color="notselected"
                                >
                                    {mine
                                        ? `${user?.full_name ?? 'Tú'} (agrónomo)`
                                        : (consultation.requester_name ??
                                          'Agricultor')}{' '}
                                    · {formatDate(message.created_at, true)}
                                </Text>
                                <Text variant="body">{message.body}</Text>
                            </View>
                        );
                    })}
                </View>

                {isClosed ? (
                    <View style={styles.section}>
                        <Text variant="subtitle">
                            {consultation.status === 'cancelled'
                                ? 'Consulta cancelada'
                                : 'Consulta resuelta'}
                        </Text>
                        {consultation.status === 'closed' ? (
                            <>
                                <Text variant="body">
                                    Diagnóstico confirmado:{' '}
                                    {humanizeLabel(
                                        consultation.verified_label ??
                                            consultation.model_label
                                    )}
                                </Text>
                                <Text
                                    variant="caption"
                                    color="notselected"
                                >
                                    {consultation.model_was_correct
                                        ? 'El agrónomo confirmó el diagnóstico automático.'
                                        : 'El agrónomo corrigió el diagnóstico automático.'}
                                </Text>
                            </>
                        ) : (
                            <Text variant="caption" color="notselected">
                                Esta consulta fue cancelada.
                            </Text>
                        )}
                    </View>
                ) : (
                    <View style={styles.section}>
                        <Text variant="subtitle">Responder</Text>

                        {error ? (
                            <View style={styles.feedbackError}>
                                <Text color="danger">{error}</Text>
                            </View>
                        ) : null}

                        <Text variant="caption" color="notselected">
                            Etiqueta verificada (catálogo de plagas)
                        </Text>
                        <View style={styles.chipRow}>
                            {pestOptions.map((option) => {
                                const active =
                                    verifiedLabel === option.model_label;

                                return (
                                    <Pressable
                                        key={option.id}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected: active }}
                                        onPress={() =>
                                            setVerifiedLabel(option.model_label)
                                        }
                                        style={[
                                            styles.chip,
                                            active && styles.chipActive,
                                        ]}
                                    >
                                        <Text
                                            variant="caption"
                                            color={
                                                active
                                                    ? 'textOnPrimary'
                                                    : 'text'
                                            }
                                        >
                                            {option.common_name}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Text variant="caption" color="notselected">
                            ¿El modelo acertó?
                        </Text>
                        <View style={styles.chipRow}>
                            {[
                                [true, 'Sí acertó'],
                                [false, 'No acertó'],
                            ].map(([value, label]) => {
                                const active = modelWasCorrect === value;

                                return (
                                    <Pressable
                                        key={label}
                                        accessibilityRole="radio"
                                        accessibilityState={{ selected: active }}
                                        onPress={() => setModelWasCorrect(value)}
                                        style={[
                                            styles.chip,
                                            active && styles.chipActive,
                                        ]}
                                    >
                                        <Text
                                            variant="caption"
                                            color={
                                                active
                                                    ? 'textOnPrimary'
                                                    : 'text'
                                            }
                                        >
                                            {label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Text variant="caption" color="notselected">
                            Mensaje para el agricultor
                        </Text>
                        <TextInput
                            multiline
                            value={draft}
                            onChangeText={setDraft}
                            placeholder="Escribe la respuesta o recomendación…"
                            placeholderTextColor={theme.colors.notselected}
                            selectionColor={theme.colors.primary}
                            accessibilityLabel="Mensaje para el agricultor"
                            style={styles.textarea}
                        />

                        <View style={styles.actions}>
                            <Button
                                title="Marcar como resuelta"
                                variant="outline"
                                onPress={() =>
                                    resolve.mutate({
                                        id,
                                        verifiedLabel:
                                            verifiedLabel ??
                                            consultation.verified_label ??
                                            consultation.model_label,
                                        modelWasCorrect:
                                            modelWasCorrect ??
                                            consultation.model_was_correct ??
                                            true,
                                    })
                                }
                                disabled={!canResolve || resolve.isPending}
                                loading={resolve.isPending}
                            />
                        </View>

                        {!canResolve ? (
                            <Text variant="caption" color="notselected">
                                {hasReply
                                    ? 'Elige la etiqueta verificada o indica si el modelo acertó para resolver.'
                                    : 'Envía tu respuesta al agricultor para poder marcar la consulta como resuelta.'}
                            </Text>
                        ) : null}
                    </View>
                )}
                </ScrollView>

                {!isClosed ? (
                    <View
                        style={[
                            styles.footer,
                            {
                                paddingBottom:
                                    Platform.OS === 'web'
                                        ? `calc(${safeAreaBottom} + ${theme.spacing.md}px)`
                                        : theme.spacing.md,
                            },
                        ]}
                    >
                        {sendMessage.isSuccess ? (
                            <View style={styles.feedbackSuccess}>
                                <Text color="success">
                                    Respuesta enviada al agricultor.
                                </Text>
                            </View>
                        ) : null}
                        <Button
                            title="Enviar respuesta"
                            onPress={handleSend}
                            disabled={!trimmedDraft || sendMessage.isPending}
                            loading={sendMessage.isPending}
                        />
                    </View>
                ) : null}
            </KeyboardAvoidingView>
        </View>
    );
}
