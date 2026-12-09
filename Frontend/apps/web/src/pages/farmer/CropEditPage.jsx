/**
 * Documento: edición de cultivo (web).
 * El contrato `PATCH /crops/{id}` solo permite editar tipo, estado y etapa; el
 * lote, la fecha y la ubicación se muestran como solo lectura. Guarda con
 * `PATCH`, elimina con `DELETE` y confirma con el diálogo compartido.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useNavigate, useParams } from 'react-router-dom';
import {
    CROP_STATUS_LABELS,
    formatCoordinates,
    formatCropDate,
    updateCropSchema,
    useCropTypes,
    useCrops,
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
import { CropSavedDialog } from '../../components/CropSavedDialog';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropEditPage.styles';

/** Estados que el usuario puede asignar; descartar sigue siendo el botón aparte. */
const STATUS_OPTIONS = [
    { id: 'active', label: CROP_STATUS_LABELS.active },
    { id: 'harvested', label: CROP_STATUS_LABELS.harvested },
];

/**
 * Formulario de edición; se monta solo cuando el cultivo ya está disponible
 * para inicializar los campos con sus valores actuales.
 */
function CropEditForm({ crop, cropTypes }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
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
    const typeName = typeOptions.find((option) => option.id === cropTypeId)?.label;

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
            onSuccess: () => navigate(ROUTES.farmerCrops),
        });
    };

    const errorMessage =
        updateCrop.error?.message ?? deleteCrop.error?.message;

    return (
        <>
            <Text variant="title" color="primary">
                Editar Cultivo
            </Text>

            <View style={styles.grid}>
                <View style={styles.card}>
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
                </View>

                <View style={styles.card}>
                    <Text variant="subtitle">Datos Del Cultivo</Text>

                    {/* Solo lectura: el contrato no permite editar lote ni fecha. */}
                    <View style={styles.readonly}>
                        <View style={styles.readonlyRow}>
                            <Text variant="label" color="notselected">
                                Nombre Del Lote
                            </Text>
                            <Text>{crop.name}</Text>
                        </View>
                        <View style={styles.readonlyRow}>
                            <Text variant="label" color="notselected">
                                Fecha De Siembra
                            </Text>
                            <Text>
                                {crop.planted_on
                                    ? formatCropDate(crop.planted_on)
                                    : 'Sin fecha'}
                            </Text>
                        </View>
                    </View>

                    <Text variant="subtitle">Ubicación</Text>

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

            {errorMessage ? (
                <Text variant="caption" color="danger">
                    {errorMessage}
                </Text>
            ) : null}

            <View style={styles.actions}>
                <View style={styles.action}>
                    <Button
                        title="Guardar Cambios"
                        fullWidth
                        disabled={!canSave}
                        loading={updateCrop.isPending}
                        onPress={handleSave}
                    />
                </View>
                <View style={styles.action}>
                    <Button
                        title="Eliminar Cultivo"
                        variant="danger"
                        fullWidth
                        loading={deleteCrop.isPending}
                        onPress={() => setDeleteOpen(true)}
                    />
                </View>
            </View>

            <CropSavedDialog
                visible={Boolean(savedCrop)}
                crop={savedCrop}
                typeName={typeName}
                title="Cultivo Actualizado"
                message="Los cambios se guardaron correctamente"
                onOpenCrops={() => navigate(ROUTES.farmerCrops)}
                onOpenDetail={(updated) =>
                    navigate(`${ROUTES.farmerCrops}/${updated.id}`)
                }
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
        </>
    );
}

export default function CropEditPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { cropId } = useParams();
    const cropsQuery = useCrops();
    const cropTypes = useCropTypes();
    const crop = cropsQuery.data?.find((item) => item.id === cropId);
    const goBack = () =>
        navigate(crop ? `${ROUTES.farmerCrops}/${crop.id}` : ROUTES.farmerCrops);

    return (
        <FarmerLayout onBack={goBack}>
            {cropsQuery.isLoading ? (
                <Text color="notselected">Cargando cultivo…</Text>
            ) : null}

            {cropsQuery.isError ? (
                <Text color="danger">No se pudo cargar el cultivo.</Text>
            ) : null}

            {cropsQuery.isSuccess && !crop ? (
                <View style={styles.empty}>
                    <Text color="notselected">
                        No encontramos ese cultivo en tu cuenta.
                    </Text>
                    <Button
                        title="Volver a Mis Cultivos"
                        onPress={() => navigate(ROUTES.farmerCrops)}
                    />
                </View>
            ) : null}

            {crop ? <CropEditForm crop={crop} cropTypes={cropTypes} /> : null}
        </FarmerLayout>
    );
}
