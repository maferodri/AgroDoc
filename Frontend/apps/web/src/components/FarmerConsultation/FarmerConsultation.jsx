/**
 * Documento: seguimiento de una consulta para el agricultor (solo web).
 * Presentacional: muestra el estado del caso, la conversación con el agrónomo y
 * una respuesta. Así el agricultor ve cuándo su caso fue respondido o resuelto.
 * Los datos y acciones llegan por props; la página del historial los conecta.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Text, useTheme } from '@agrodoc/ui';
import { CONSULTATION_STATUS, humanizeLabel } from '@agrodoc/features';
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
 * @param {object} consultation Consulta del contrato `ConsultationDetail`.
 * @param {object[]} [messages] Conversación (`ConsultationMessage[]`).
 * @param {boolean} [loading] Conversación cargando.
 * @param {boolean} [sending] Envío en curso.
 * @param {string} [error] Error de la última acción.
 * @param {(body: string) => void} [onSend] Envía un mensaje al agrónomo.
 */
export function FarmerConsultation({
    consultation,
    messages = [],
    loading = false,
    sending = false,
    error,
    onSend,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [draft, setDraft] = useState('');
    const trimmedDraft = draft.trim();

    const status = CONSULTATION_STATUS[consultation.status] ?? {
        label: consultation.status,
        variant: 'inactive',
    };
    const closed =
        consultation.status === 'closed' ||
        consultation.status === 'cancelled';

    const handleSend = () => {
        if (!trimmedDraft) {
            return;
        }

        onSend?.(trimmedDraft);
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
            ) : (
                <Text variant="caption" color="notselected">
                    Un agrónomo revisa tu caso. Aquí verás sus respuestas.
                </Text>
            )}

            <View style={styles.messages}>
                {loading ? (
                    <Text color="notselected">Cargando mensajes…</Text>
                ) : null}

                {!loading && messages.length === 0 ? (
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

            {error ? <Text color="danger">{error}</Text> : null}

            {!closed ? (
                <View style={styles.reply}>
                    <Text variant="caption" color="notselected">
                        Mensaje para el agrónomo
                    </Text>
                    <textarea
                        aria-label="Mensaje para el agrónomo"
                        placeholder="Escribe un mensaje al agrónomo…"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        style={styles.textarea}
                    />
                    <Button
                        title="Enviar mensaje"
                        onPress={handleSend}
                        disabled={!trimmedDraft || sending}
                        loading={sending}
                    />
                </View>
            ) : null}
        </View>
    );
}
