/**
 * Documento: panel de detalle de una consulta (solo web).
 * Presentacional: muestra imagen grande, top_k del modelo, tratamientos
 * sugeridos, datos del cultivo, la conversación y el formulario de respuesta.
 * Los datos y acciones llegan por props; la página del agrónomo los conecta a
 * `@agrodoc/features`.
 */
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Badge, Button, ConfidenceBar, Text, useTheme } from '@agrodoc/ui';
import {
    CONSULTATION_STATUS,
    confidencePercent,
    humanizeLabel,
    imageSource,
} from '@agrodoc/features';
import { getStyles } from './ConsultationDetail.styles';

/** Tratamientos ordenados como los define el contrato: alta → media → baja. */
const PRIORITY_VARIANT = { alta: 'danger', media: 'warning', baja: 'outline' };

/** Fecha corta y legible para la conversación. */
function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '';
    }

    return date.toLocaleString('es-HN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

/**
 * @param {object} consultation Consulta del contrato `Consultation`.
 * @param {object} [pest] Detalle de plaga (`PestDetail`) con tratamientos.
 * @param {object} [crop] Cultivo del caso (`Crop`).
 * @param {object[]} [messages] Mensajes (`ConsultationMessage[]`).
 * @param {string} [authorName] Nombre del agricultor, para distinguir mensajes.
 * @param {string} [agronomistName] Nombre del agrónomo autenticado.
 * @param {object[]} [pestOptions] Catálogo `/pests` para `verified_label`.
 * @param {boolean} [loading] Carga del detalle, tratamientos o conversación.
 * @param {boolean} [sending] Envío de mensaje en curso.
 * @param {boolean} [resolving] Resolución en curso.
 * @param {string} [error] Mensaje de error de la última acción.
 * @param {(body: string) => void} [onSend] Envía un mensaje.
 * @param {(label: string|null) => void} [onVerifiedLabelChange] Elige la etiqueta.
 * @param {(value: boolean) => void} [onModelCorrectChange] Indica si el modelo acertó.
 * @param {() => void} [onResolve] Marca la consulta como resuelta.
 * @param {() => void} [onBack] Vuelve a la bandeja.
 */
export function ConsultationDetail({
    consultation,
    pest,
    crop,
    messages = [],
    authorName = 'Agricultor',
    agronomistName = 'Tú (agrónomo)',
    pestOptions = [],
    loading = false,
    sending = false,
    resolving = false,
    error,
    onSend,
    onVerifiedLabelChange,
    onModelCorrectChange,
    onResolve,
    onBack,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [draft, setDraft] = useState('');
    const trimmedDraft = draft.trim();

    // La selección vive en el componente: el backend solo guarda `verified_label`
    // y `model_was_correct` al resolver, así que no llegan con el detalle abierto.
    const [verifiedLabel, setVerifiedLabel] = useState(
        consultation.verified_label ?? null
    );
    const [modelWasCorrect, setModelWasCorrect] = useState(
        consultation.model_was_correct ?? null
    );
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
    // El detalle ya trae los tratamientos ordenados por prioridad dentro del
    // diagnóstico; la plaga (`pest`) queda como respaldo para el catálogo.
    const treatments =
        consultation.diagnosis?.treatments?.length
            ? consultation.diagnosis.treatments
            : pest?.treatments ?? [];
    // `crop` del detalle es `CropRef` (tipo + lote); el crop completo llega por props.
    const cropRef = consultation.crop;
    const cropRows = crop
        ? [
              ['Lote', crop.name],
              ['Etapa', crop.growth_stage ?? '—'],
              ['Estado', crop.status],
              ['Sembrado', crop.planted_on ?? '—'],
              ['Latitud', crop.latitude ?? '—'],
              ['Longitud', crop.longitude ?? '—'],
          ]
        : cropRef
          ? [
                ['Tipo de cultivo', cropRef.crop_type],
                ['Lote', cropRef.lot],
            ]
          : null;

    /** Envía el borrador; no toca el estado si está vacío. */
    const handleSend = () => {
        if (!trimmedDraft) {
            return;
        }

        onSend?.(trimmedDraft);
        setDraft('');
    };

    return (
        <ScrollView
            testID="consultation-detail"
            style={styles.screen}
            contentContainerStyle={styles.content}
        >
            <View style={styles.toolbar}>
                {onBack ? (
                    <Text
                        variant="link"
                        color="primary"
                        onPress={onBack}
                        accessibilityRole="button"
                    >
                        ← Volver a la bandeja
                    </Text>
                ) : null}
            </View>

            <View style={styles.header}>
                <View style={styles.headerText}>
                    <Text variant="title">
                        {humanizeLabel(consultation.model_label)}
                    </Text>
                    <Text variant="caption" color="notselected">
                        Diagnóstico automático · {formatDate(consultation.created_at)}
                    </Text>
                </View>
                <View style={styles.headerSide}>
                    <Badge variant={status.variant}>{status.label}</Badge>
                    <Text variant="subtitle" color="primary">
                        {confidencePercent(consultation.model_confidence)}
                    </Text>
                </View>
            </View>

            <View style={styles.imageBlock}>
                <Image
                    source={{ uri: imageSource(consultation.image_path) }}
                    style={styles.image}
                    resizeMode="cover"
                    accessibilityLabel={`Foto del cultivo de ${authorName}`}
                />

                <View style={styles.section}>
                    <Text variant="subtitle">Confianza del modelo</Text>
                    <ConfidenceBar
                        value={Number(consultation.model_confidence) * 100}
                        label="Diagnóstico automático"
                        showHint={false}
                    />
                </View>
            </View>

            <View style={styles.section}>
                <Text variant="subtitle">Tratamientos sugeridos</Text>

                {loading ? (
                    <Text color="notselected">Cargando tratamientos…</Text>
                ) : null}

                {!loading && !treatments.length ? (
                    <Text color="notselected">
                        El catálogo no tiene tratamientos para esta etiqueta.
                    </Text>
                ) : null}

                {treatments.map((treatment) => (
                    <View key={treatment.id ?? treatment.title} style={styles.treatment}>
                        <View style={styles.treatmentHeader}>
                            <Text variant="body">{treatment.title}</Text>
                            <Text
                                variant="caption"
                                color={
                                    PRIORITY_VARIANT[treatment.priority] === 'danger'
                                        ? 'danger'
                                        : PRIORITY_VARIANT[treatment.priority] === 'warning'
                                          ? 'warning'
                                          : 'notselected'
                                }
                            >
                                Prioridad {treatment.priority}
                            </Text>
                        </View>
                        <Text variant="caption" color="notselected">
                            {treatment.treatment_type}
                            {treatment.dose ? ` · ${treatment.dose}` : ''}
                        </Text>
                        <Text variant="body">{treatment.recommendation}</Text>
                    </View>
                ))}
            </View>

            <View style={styles.section}>
                <Text variant="subtitle">Datos del cultivo</Text>

                {!cropRows ? (
                    <Text color="notselected">
                        {loading ? 'Cargando cultivo…' : 'Sin datos del cultivo.'}
                    </Text>
                ) : (
                    <View style={styles.dataGrid}>
                        {cropRows.map(([label, value]) => (
                            <View key={label} style={styles.dataItem}>
                                <Text variant="caption" color="notselected">
                                    {label}
                                </Text>
                                <Text variant="body">{String(value)}</Text>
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
                                mine ? styles.messageMine : styles.messageTheirs,
                            ]}
                        >
                            <Text variant="caption" color="notselected">
                                {mine ? agronomistName : authorName} ·{' '}
                                {formatDate(message.created_at)}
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
                            <Text variant="caption" color="notselected">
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

                {error ? <Text color="danger">{error}</Text> : null}

                <View style={styles.field}>
                    <Text variant="caption" color="notselected">
                        Etiqueta verificada (catálogo de plagas)
                    </Text>
                    <select
                        aria-label="Etiqueta verificada"
                        data-testid="verified-label-select"
                        value={verifiedLabel ?? ''}
                        onChange={(event) => {
                            const value = event.target.value || null;
                            setVerifiedLabel(value);
                            onVerifiedLabelChange?.(value);
                        }}
                        style={styles.select}
                    >
                        <option value="">Sin verificar</option>
                        {pestOptions.map((option) => (
                            <option key={option.id} value={option.model_label}>
                                {option.common_name} ({option.model_label})
                            </option>
                        ))}
                        {/* Conserva la etiqueta ya guardada aunque no esté en el catálogo. */}
                        {verifiedLabel &&
                        !pestOptions.some(
                            (option) => option.model_label === verifiedLabel
                        ) ? (
                            <option value={verifiedLabel}>
                                {humanizeLabel(verifiedLabel)}
                            </option>
                        ) : null}
                    </select>
                </View>

                <View style={styles.field}>
                    <Text variant="caption" color="notselected">
                        ¿El modelo acertó?
                    </Text>
                    <View style={styles.choiceRow}>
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
                                    onPress={() => {
                                        setModelWasCorrect(value);
                                        onModelCorrectChange?.(value);
                                    }}
                                    style={[
                                        styles.choice,
                                        active && styles.choiceActive,
                                    ]}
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
                </View>

                <View style={styles.field}>
                    <Text variant="caption" color="notselected">
                        Mensaje para el agricultor
                    </Text>
                    <textarea
                        aria-label="Mensaje"
                        placeholder="Escribe la respuesta o recomendación…"
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                        style={styles.textarea}
                    />
                </View>

                <View style={styles.actions}>
                    <Button
                        title="Enviar respuesta"
                        onPress={handleSend}
                        disabled={!trimmedDraft || sending}
                        loading={sending}
                    />
                    <Button
                        title="Marcar como resuelta"
                        variant="outline"
                        onPress={onResolve}
                        disabled={!canResolve || resolving}
                        loading={resolving}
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
    );
}
