/**
 * Documento: edición de cultivo (móvil).
 * El contrato `PATCH /crops/{id}` solo permite editar tipo, estado y etapa; el
 * lote, la fecha y la ubicación se muestran como solo lectura. Guarda con
 * `PATCH`, elimina con `DELETE` y confirma con la hoja de éxito compartida.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
    CROP_STATUS_LABELS,
    formatCoordinates,
    formatCropDate,
    updateCropSchema,
    useCropTypes,
    useDeleteCrop,
    useUpdateCrop,
} from '@agrodoc/features';
import {
    Button,
    ConfirmDialog,
    FormField,
    Icon,
    SelectField,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { CropSavedSheet } from '../../components/CropSavedSheet';
import { TopBar } from '../../components/TopBar';
import { safeAreaBottom } from '../../config/webLayout';
import { getStyles } from './CropEditScreen.styles';

/** Estados que el usuario puede asignar; descartar sigue siendo el botón aparte. */
const STATUS_OPTIONS = [
    { id: 'active', label: CROP_STATUS_LABELS.active },
    { id: 'harvested', label: CROP_STATUS_LABELS.harvested },
];

/**
 * @param {object} crop Cultivo que se va a editar.
 * @param {() => void} onBack Vuelve al detalle del cultivo.
 * @param {() => void} onOpenCrops Vuelve a «Mis Cultivos».
 * @param {(crop: object) => void} onOpenDetail Abre el detalle actualizado.
 */
export default function CropEditScreen({
    crop,
    onBack,
    onOpenCrops,
    onOpenDetail,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropTypes = useCropTypes();
    const updateCrop = useUpdateCrop();
    const deleteCrop = useDeleteCrop();

    const [cropTypeId, setCropTypeId] = useState(crop.crop_type_id);
    const [status, setStatus] = useState(crop.status);
    const [growthStage, setGrowthStage] = useState(crop.growth_stage ?? '');
    const [savedCrop, setSavedCrop] = useState(null);
    const [deleteOpen, setDeleteOpen] = useState(false);

    const typeOptions = (cropTypes.data ?? []).map((type) => ({
        id: type.id,
        label: type.name_es,
    }));

    const canSave = Boolean(cropTypeId) && Boolean(status) && !updateCrop.isPending;

    /** Valida los tres campos editables y envía el PATCH al backend. */
    const handleSave = () => {
        const parsed = updateCropSchema.safeParse({
            crop_type_id: cropTypeId,
            status,
            growth_stage: growthStage.trim() || null,
        });

        if (!parsed.success) {
            return;
        }

        updateCrop.mutate(
            { id: crop.id, payload: parsed.data },
            { onSuccess: (updated) => setSavedCrop(updated) }
        );
    };

    /** Elimina lógicamente el cultivo y vuelve a la lista. */
    const handleDelete = () => {
        deleteCrop.mutate(crop.id, {
            onSuccess: () => {
                setDeleteOpen(false);
                onOpenCrops();
            },
        });
    };

    const errorMessage =
        updateCrop.error?.message ?? deleteCrop.error?.message;

    return (
        <View style={styles.screen}>
            <TopBar
                title="Editar Cultivo"
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
                rightActions={[
                    {
                        icon: 'bell',
                        label: 'Notificaciones',
                        disabled: true,
                    },
                ]}
            />

            <ScrollView
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                {/* Solo lectura: el contrato no permite editar lote ni fecha. */}
                <View style={styles.field}>
                    <Text variant="label" color="text">
                        Datos Del Cultivo
                    </Text>
                    <View style={styles.readonlyCard}>
                        <View style={styles.readonlyRow}>
                            <Text variant="caption" color="notselected">
                                Nombre Del Lote
                            </Text>
                            <Text>{crop.name}</Text>
                        </View>
                        <View style={styles.readonlyRow}>
                            <Text variant="caption" color="notselected">
                                Fecha De Siembra
                            </Text>
                            <Text>
                                {crop.planted_on
                                    ? formatCropDate(crop.planted_on)
                                    : 'Sin fecha'}
                            </Text>
                        </View>
                    </View>
                </View>

                <SelectField
                    label="Tipo De Cultivo"
                    placeholder="Seleccionar cultivo"
                    options={typeOptions}
                    selectedId={cropTypeId}
                    onSelect={(option) => setCropTypeId(option.id)}
                    loading={cropTypes.isPending}
                    loadingText="Cargando tipos de cultivo…"
                    error={cropTypes.isError}
                    errorText="No se pudo cargar el catálogo de cultivos."
                    onRetry={() => cropTypes.refetch()}
                    emptyText="No hay tipos de cultivo registrados en el servidor."
                />

                <SelectField
                    label="Estado"
                    placeholder="Seleccionar estado"
                    options={STATUS_OPTIONS}
                    selectedId={status}
                    onSelect={(option) => setStatus(option.id)}
                />

                <FormField
                    label="Etapa De Crecimiento"
                    placeholder="Ej. Floración"
                    value={growthStage}
                    onChangeText={setGrowthStage}
                    maxLength={50}
                    helperText="Opcional; déjalo vacío si no aplica"
                />

                <View style={styles.field}>
                    <Text variant="label" color="text">
                        Ubicación
                    </Text>
                    <View style={styles.locationCard}>
                        {/* Solo lectura: el backend no permite editar coordenadas. */}
                        <View style={styles.map}>
                            <Icon
                                name="geoAlt"
                                size={theme.typography.fontSize.xxxl}
                                color={theme.colors.primary}
                            />
                            <Text variant="caption" color="notselected">
                                {formatCoordinates(crop)}
                            </Text>
                        </View>
                        <View style={styles.locationNote}>
                            <Icon
                                name="info"
                                size={theme.typography.fontSize.base}
                                color={theme.colors.primary}
                            />
                            <Text variant="caption" color="notselected">
                                La Ubicación No Se Puede Editar
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>

            <View
                style={[
                    styles.footer,
                    { paddingBottom: safeAreaBottom + theme.spacing.md },
                ]}
            >
                {errorMessage ? (
                    <Text variant="caption" color="danger">
                        {errorMessage}
                    </Text>
                ) : null}

                <Button
                    title="Guardar Edición"
                    fullWidth
                    disabled={!canSave}
                    loading={updateCrop.isPending}
                    onPress={handleSave}
                />
                <Button
                    title="Eliminar Cultivo"
                    variant="outline"
                    fullWidth
                    loading={deleteCrop.isPending}
                    onPress={() => setDeleteOpen(true)}
                    style={{ borderColor: theme.colors.danger }}
                    labelStyle={{ color: theme.colors.danger }}
                />
            </View>

            <CropSavedSheet
                visible={Boolean(savedCrop)}
                title="Cultivo Actualizado"
                onOpenCrops={onOpenCrops}
                onOpenDetail={() => savedCrop && onOpenDetail(savedCrop)}
            />

            <ConfirmDialog
                visible={deleteOpen}
                title="Eliminar Cultivo"
                message="El cultivo se marcará como descartado y dejará de estar activo."
                confirmLabel="Eliminar"
                destructive
                loading={deleteCrop.isPending}
                onConfirm={handleDelete}
                onCancel={() => setDeleteOpen(false)}
            />
        </View>
    );
}
