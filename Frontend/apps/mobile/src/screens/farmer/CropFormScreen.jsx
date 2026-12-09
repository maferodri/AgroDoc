/**
 * Documento: alta de cultivo (móvil).
 * Formulario con lote, tipo de cultivo, ubicación por GPS, fecha de siembra y
 * etapa de crecimiento. Valida con el esquema del feature, guarda con
 * `POST /crops` y confirma el alta en la hoja de éxito compartida. Las
 * coordenadas son obligatorias e inmutables.
 */
import { useMemo, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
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
import { FadeView } from '../../components/FadeView/FadeView';
import { CropLocationMap } from '../../components/CropLocationMap';
import { CropSavedSheet } from '../../components/CropSavedSheet';
import { TopBar } from '../../components/TopBar';
import { getCurrentCoordinates } from '../../config/location';
import { safeAreaBottom } from '../../config/webLayout';
import { getStyles } from './CropFormScreen.styles';

/**
 * Hoja inferior del permiso de ubicación.
 *
 * @param {boolean} visible Controla la apertura.
 * @param {() => void} onClose Cierra la hoja.
 * @param {React.ReactNode} children Contenido de la hoja.
 */
function Sheet({ visible, onClose, children }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View style={styles.backdrop}>
                <View style={styles.sheet}>{children}</View>
            </View>
        </Modal>
    );
}

/**
 * @param {() => void} onBack Vuelve a la lista de cultivos.
 * @param {() => void} onOpenCrops Vuelve a «Mis Cultivos» tras guardar.
 * @param {(crop: object) => void} onOpenDetail Abre el detalle del cultivo creado.
 */
export default function CropFormScreen({ onBack, onOpenCrops, onOpenDetail }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropTypes = useCropTypes();
    const createCrop = useCreateCrop();

    const [name, setName] = useState('');
    const [cropType, setCropType] = useState(null);
    const [coordinates, setCoordinates] = useState(null);
    const [plantedOn, setPlantedOn] = useState('');
    const [growthStage, setGrowthStage] = useState('');
    const [permissionVisible, setPermissionVisible] = useState(false);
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

    /** Abre el permiso del sistema y guarda las coordenadas obtenidas. */
    const handleAllowLocation = async () => {
        setPermissionVisible(false);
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
        <View style={styles.screen}>
            <TopBar
                title="Registrar Cultivo"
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

            <FadeView>
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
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

                    <View style={styles.field}>
                        <Text variant="label" color="text">
                            Ubicación
                        </Text>
                        <View style={styles.locationCard}>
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
                                icon={
                                    <Icon
                                        name="geoAlt"
                                        size={theme.typography.fontSize.base}
                                        color={theme.colors.textOnPrimary}
                                    />
                                }
                                fullWidth
                                onPress={() => setPermissionVisible(true)}
                            />
                        </View>
                        {locationError ? (
                            <Text variant="caption" color="danger">
                                {locationError}
                            </Text>
                        ) : null}
                    </View>

                    <FormField
                        label="Fecha De Siembra"
                        placeholder="MM/DD/YYYY"
                        value={plantedOn}
                        onChangeText={(text) =>
                            setPlantedOn(updatePlantingDateInput(plantedOn, text))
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
                </ScrollView>
            </FadeView>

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
                    title="Guardar Cultivo"
                    fullWidth
                    disabled={!canSave}
                    loading={createCrop.isPending}
                    onPress={handleSave}
                />
            </View>

            <Sheet
                visible={permissionVisible}
                onClose={() => setPermissionVisible(false)}
            >
                <View style={styles.sheetIcon}>
                    <Icon
                        name="check"
                        size={theme.typography.fontSize.xxl}
                        color={theme.colors.textOnPrimary}
                    />
                </View>
                <Text variant="title" color="primary" align="center">
                    Obtener Ubicación
                </Text>
                <Text align="center" color="notselected">
                    AgroDoc utiliza tu ubicación para referenciar tus lotes y
                    proporcionar datos climáticos precisos para tus cultivos.
                </Text>
                <Button
                    title="Permitir"
                    fullWidth
                    onPress={handleAllowLocation}
                />
                <Button
                    title="Cancelar"
                    variant="outline"
                    fullWidth
                    onPress={() => setPermissionVisible(false)}
                />
            </Sheet>

            <CropSavedSheet
                visible={Boolean(savedCrop)}
                onOpenCrops={onOpenCrops}
                onOpenDetail={() => savedCrop && onOpenDetail(savedCrop)}
            />
        </View>
    );
}
