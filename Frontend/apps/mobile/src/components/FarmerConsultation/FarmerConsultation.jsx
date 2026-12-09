/**
 * Documento: seguimiento de una consulta para el agricultor (móvil).
 * Muestra el estado del caso, la conversación con el agrónomo y permite
 * responder mientras la consulta siga abierta. Así el agricultor ve cuándo su
 * caso fue respondido o marcado como resuelto.
 */
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import {
    CONSULTATION_STATUS,
    humanizeLabel,
    useConsultationDetail,
    useConsultationMessages,
    useSendMessage,
} from '@agrodoc/features';
import { Badge, Button, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './FarmerConsultation.styles';

/** Fecha y hora corta para las burbujas de la conversación. */
function formatWhen(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('es-HN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/**
 * @param {string} consultationId Consulta vinculada al diagnóstico.
 */
export function FarmerConsultation({ consultationId }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const detailQuery = useConsultationDetail({ id: consultationId });
    const messagesQuery = useConsultationMessages({ id: consultationId });
    const sendMessage = useSendMessage();
    const [draft, setDraft] = useState('');

    const consultation = detailQuery.data;
    const messages = messagesQuery.data ?? [];

    if (detailQuery.isLoading || !consultation) {
        return (
            <View style={styles.section}>
                <Text variant="subtitle">Seguimiento con el agrónomo</Text>
                <Text color="notselected">Cargando seguimiento…</Text>
            </View>
        );
    }

    const status = CONSULTATION_STATUS[consultation.status] ?? {
        label: consultation.status,
        variant: 'inactive',
    };
    const closed =
        consultation.status === 'closed' ||
        consultation.status === 'cancelled';
    const trimmed = draft.trim();

    const handleSend = () => {
        if (!trimmed) {
            return;
        }

        sendMessage.mutate({ id: consultationId, body: trimmed });
        setDraft('');
    };

    return (
        <View style={styles.section}>
            <View style={styles.header}>
                <Text variant="subtitle" style={styles.headerTitle}>
                    Seguimiento con el agrónomo
                </Text>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            {consultation.status === 'closed' ? (
                <Text variant="body">
                    Diagnóstico confirmado:{' '}
                    {humanizeLabel(
                        consultation.verified_label ??
                            consultation.model_label
                    )}
                </Text>
            ) : consultation.status === 'cancelled' ? (
                <Text variant="caption" color="notselected">
                    Esta consulta fue cancelada.
                </Text>
            ) : consultation.status === 'answered' ? (
                <Text variant="caption" color="notselected">
                    El agrónomo respondió. Revisa su mensaje abajo.
                </Text>
            ) : consultation.status === 'open' ? (
                <Text variant="caption" color="notselected">
                    Tu consulta espera a que un agrónomo la tome.
                </Text>
            ) : (
                <Text variant="caption" color="notselected">
                    Un agrónomo revisa tu caso. Aquí verás sus respuestas.
                </Text>
            )}

            {messagesQuery.isError ? (
                <Text color="danger">
                    No se pudo cargar la conversación.
                </Text>
            ) : null}

            <View style={styles.messages}>
                {messages.length === 0 ? (
                    <Text color="notselected">
                        Aún no hay mensajes. El agrónomo te responderá aquí.
                    </Text>
                ) : null}

                {messages.map((message) => {
                    const mine = message.author_role === 'farmer';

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
                            <Text variant="caption" color="notselected">
                                {mine ? 'Tú' : 'Agrónomo'} ·{' '}
                                {formatWhen(message.created_at)}
                            </Text>
                            <Text variant="body">{message.body}</Text>
                        </View>
                    );
                })}
            </View>

            {sendMessage.error ? (
                <Text color="danger">{sendMessage.error.message}</Text>
            ) : null}

            {!closed ? (
                <View style={styles.reply}>
                    <TextInput
                        multiline
                        value={draft}
                        onChangeText={setDraft}
                        placeholder="Escribe un mensaje al agrónomo…"
                        placeholderTextColor={theme.colors.notselected}
                        selectionColor={theme.colors.primary}
                        accessibilityLabel="Mensaje al agrónomo"
                        style={styles.textarea}
                    />
                    <Button
                        title="Enviar mensaje"
                        onPress={handleSend}
                        disabled={!trimmed || sendMessage.isPending}
                        loading={sendMessage.isPending}
                    />
                </View>
            ) : null}
        </View>
    );
}
