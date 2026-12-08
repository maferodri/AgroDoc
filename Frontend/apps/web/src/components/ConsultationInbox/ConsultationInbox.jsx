/**
 * Documento: bandeja de consultas del agrónomo (solo web).
 * Lista las consultas abiertas con imagen, diagnóstico automático y confianza,
 * y permite ordenarlas por más antigua o por urgencia. Presentacional: la
 * consulta seleccionada y las acciones llegan por props.
 */
import { useMemo } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Badge, Text, useTheme } from '@agrodoc/ui';
import {
    confidenceLevel,
    confidencePercent,
    humanizeLabel,
    imageSource,
} from '@agrodoc/features';
import { getStyles } from './ConsultationInbox.styles';

/** Variante del badge según la confianza del modelo. */
const LEVEL_VARIANT = { low: 'danger', medium: 'warning', high: 'healthy' };
const LEVEL_LABEL = { low: 'Urgente', medium: 'Media', high: 'Alta' };

/**
 * @param {object[]} consultations Consultas a mostrar (ya ordenadas).
 * @param {'oldest'|'urgency'} sort Orden activo.
 * @param {(sort: 'oldest'|'urgency') => void} onSortChange Cambia el orden.
 * @param {string} [selectedId] Consulta abierta en el detalle.
 * @param {(id: string) => void} onSelect Abre una consulta.
 * @param {boolean} [loading] Consultas cargando.
 * @param {boolean} [error] Falló la carga.
 */
export function ConsultationInbox({
    consultations = [],
    sort = 'oldest',
    onSortChange,
    selectedId,
    onSelect,
    loading = false,
    error = false,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <View testID="agronomist-inbox" style={styles.container}>
            <View style={styles.header}>
                <Text variant="title">Bandeja de consultas</Text>

                <View
                    accessibilityRole="radiogroup"
                    accessibilityLabel="Ordenar bandeja"
                    style={styles.sorts}
                >
                    {[
                        ['oldest', 'Más antigua'],
                        ['urgency', 'Urgencia'],
                    ].map(([value, label]) => {
                        const active = sort === value;

                        return (
                            <Pressable
                                key={value}
                                accessibilityRole="radio"
                                accessibilityState={{ selected: active }}
                                onPress={() => onSortChange?.(value)}
                                style={[
                                    styles.sortButton,
                                    active && styles.sortButtonActive,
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

            <ScrollView contentContainerStyle={styles.list}>
                {loading ? (
                    <Text color="notselected">Cargando consultas…</Text>
                ) : null}

                {error ? (
                    <Text color="danger">
                        No se pudieron cargar las consultas.
                    </Text>
                ) : null}

                {!loading && !error && consultations.length === 0 ? (
                    <Text color="notselected">
                        No hay consultas pendientes.
                    </Text>
                ) : null}

                {consultations.map((consultation) => {
                    const level = confidenceLevel(consultation.model_confidence);
                    const selected = consultation.id === selectedId;
                    // El list item trae `image_url`; el detalle, `image_path`.
                    const image = consultation.image_url ?? consultation.image_path;
                    const percent =
                        consultation.confidence_percent ??
                        Number(consultation.model_confidence) * 100;
                    const cropLabel = consultation.crop
                        ? `${consultation.crop.crop_type} · ${consultation.crop.lot}`
                        : null;

                    return (
                        <Pressable
                            key={consultation.id}
                            accessibilityRole="button"
                            accessibilityLabel={`Consulta ${humanizeLabel(consultation.model_label)}`}
                            accessibilityState={{ selected }}
                            onPress={() => onSelect?.(consultation.id)}
                            style={({ pressed }) => [
                                styles.card,
                                selected && styles.cardSelected,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Image
                                source={{ uri: imageSource(image) }}
                                style={styles.image}
                                resizeMode="cover"
                                accessibilityLabel="Foto del cultivo"
                            />

                            <View style={styles.body}>
                                {consultation.requester_name ? (
                                    <Text variant="caption" color="notselected">
                                        {consultation.requester_name}
                                    </Text>
                                ) : null}
                                <Text variant="subtitle" numberOfLines={2}>
                                    {humanizeLabel(consultation.model_label)}
                                </Text>
                                {cropLabel ? (
                                    <Text variant="caption" color="notselected">
                                        {cropLabel}
                                    </Text>
                                ) : null}
                                <Text variant="caption" color="notselected">
                                    Confianza {confidencePercent(percent / 100)}
                                </Text>
                                <Badge variant={LEVEL_VARIANT[level]}>
                                    {LEVEL_LABEL[level]}
                                </Badge>
                            </View>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}
