/**
 * Documento: alta de cultivo (web).
 * Formulario con lote, tipo de cultivo, ubicación del navegador y fecha de
 * siembra. Valida con el esquema del feature, guarda con `POST /crops` y
 * confirma el alta en el diálogo compartido.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import {
    createCropSchema,
    formatCoordinates,
    isFuturePlantingDate,
    parsePlantingDate,
    updatePlantingDateInput,
    useCreateCrop,
    useCropTypes,
} from '@agrodoc/features';
import {
    Button,
    FormField,
    Icon,
    SelectField,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { CropLocationMap } from '../../components/CropLocationMap';
import { CropSavedDialog } from '../../components/CropSavedDialog';
import { getCurrentCoordinates } from '../../config/location';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropFormPage.styles';

export default function CropFormPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const cropTypes = useCropTypes();
    const createCrop = useCreateCrop();

    const [name, setName] = useState('');
    const [cropType, setCropType] = useState(null);
    const [coordinates, setCoordinates] = useState(null);
    const [plantedOn, setPlantedOn] = useState('');
    const [growthStage, setGrowthStage] = useState('');
    const [locationError, setLocationError] = useState(null);
    const [savedCrop, setSavedCrop] = useState(null);

    // La fecha es opcional en el contrato; si se escribe, debe ser real y no futura.
    const plantedOnIso = plantedOn.trim() ? parsePlantingDate(plantedOn) : null;
    const hasInvalidDate = plantedOn.trim().length > 0 && !plantedOnIso;
    const hasFutureDate =
        Boolean(plantedOnIso) && isFuturePlantingDate(plantedOnIso);

    // El alta exige lote, tipo y coordenadas (el backend no acepta sin ellas).
    const canSave =
        Boolean(name.trim()) &&
        Boolean(cropType) &&
        Boolean(coordinates) &&
        !hasInvalidDate &&
        !hasFutureDate;

    /** Obtiene las coordenadas del navegador y muestra el motivo si falla. */
    const handleLocation = async () => {
        setLocationError(null);

        try {
            setCoordinates(await getCurrentCoordinates());
        } catch (error) {
            setLocationError(
                error?.message ??
                    'No se pudo obtener la ubicación. Intenta de nuevo.'
            );
        }
    };

    /** Valida con el esquema del feature y envía el cultivo al backend. */
    const handleSave = () => {
        const payload = {
            name: name.trim(),
            crop_type_id: cropType?.id,
            latitude: coordinates?.latitude,
            longitude: coordinates?.longitude,
            ...(plantedOnIso ? { planted_on: plantedOnIso } : {}),
            ...(growthStage.trim()
                ? { growth_stage: growthStage.trim() }
                : {}),
        };
        const parsed = createCropSchema.safeParse(payload);

        if (!parsed.success) {
            return;
        }

        createCrop.mutate(parsed.data, {
            onSuccess: (crop) => setSavedCrop(crop),
        });
    };

    const errorMessage = createCrop.error?.message;

    return (
        <FarmerLayout
            scroll={false}
            onBack={() => navigate(ROUTES.farmerCrops)}
        >
            <View style={styles.page}>
                <View style={styles.heading}>
                    <Text variant="title" color="primary">
                        Registrar Cultivo
                    </Text>
                    <Text variant="body" color="notselected">
                        Completa los detalles para dar de alta un nuevo lote en
                        el sistema.
                    </Text>
                </View>

                <ScrollView
                    style={styles.scroll}
                    contentContainerStyle={styles.scrollContent}
                >
                    <View style={styles.grid}>
                        <View style={styles.card}>
                            <FormField
                                label="Nombre Del Lote"
                                placeholder="Ej. Lote Norte 05"
                                value={name}
                                onChangeText={setName}
                                autoCapitalize="words"
                            />

                            <SelectField
                                label="Tipo De Cultivo"
                                placeholder="Seleccionar cultivo"
                                options={(cropTypes.data ?? []).map((type) => ({
                                    id: type.id,
                                    label: type.name_es,
                                }))}
                                selectedId={cropType?.id ?? null}
                                onSelect={setCropType}
                                loading={cropTypes.isPending}
                                loadingText="Cargando tipos de cultivo…"
                                error={cropTypes.isError}
                                errorText="No se pudo cargar el catálogo de cultivos."
                                onRetry={() => cropTypes.refetch()}
                                emptyText="No hay tipos de cultivo registrados en el servidor."
                            />

                            <FormField
                                label="Fecha De Siembra"
                                placeholder="MM/DD/YYYY"
                                value={plantedOn}
                                onChangeText={(text) =>
                                    setPlantedOn(
                                        updatePlantingDateInput(
                                            plantedOn,
                                            text
                                        )
                                    )
                                }
                                keyboardType="number-pad"
                                maxLength={10}
                                error={
                                    hasInvalidDate
                                        ? 'Escribe una fecha válida.'
                                        : hasFutureDate
                                          ? 'La fecha no puede ser futura.'
                                          : undefined
                                }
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

                        <View style={styles.sideColumn}>
                            <View style={styles.card}>
                                <Text variant="subtitle">Ubicación</Text>

                                <CropLocationMap
                                    coordinates={coordinates}
                                    onChange={setCoordinates}
                                />

                                <Text variant="caption" color="notselected">
                                    {coordinates
                                        ? `${formatCoordinates(coordinates)} · toca el mapa para ajustar`
                                        : 'Toca el mapa para ubicar el lote.'}
                                </Text>

                                <Button
                                    title="Obtener Ubicación Actual"
                                    variant="outline"
                                    icon={
                                        <Icon
                                            name="geoAlt"
                                            size={
                                                theme.typography.fontSize.base
                                            }
                                            color={theme.colors.primary}
                                        />
                                    }
                                    fullWidth
                                    onPress={handleLocation}
                                />

                                {locationError ? (
                                    <Text variant="caption" color="danger">
                                        {locationError}
                                    </Text>
                                ) : null}
                            </View>
                        </View>
                    </View>

                    {errorMessage ? (
                        <Text variant="caption" color="danger">
                            {errorMessage}
                        </Text>
                    ) : null}
                </ScrollView>

                <View style={styles.actions}>
                    <Button
                        title="Guardar Cultivo"
                        fullWidth
                        disabled={!canSave}
                        loading={createCrop.isPending}
                        onPress={handleSave}
                    />
                </View>

                <CropSavedDialog
                    visible={Boolean(savedCrop)}
                    crop={savedCrop}
                    typeName={cropType?.name_es}
                    onOpenCrops={() => navigate(ROUTES.farmerCrops)}
                    onOpenDetail={(crop) =>
                        navigate(`${ROUTES.farmerCrops}/${crop.id}`)
                    }
                />
            </View>
        </FarmerLayout>
    );
}
