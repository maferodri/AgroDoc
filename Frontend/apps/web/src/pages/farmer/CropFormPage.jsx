/**
 * Documento: alta de cultivo (web).
 * Formulario con lote, tipo de cultivo, ubicación del navegador y fecha de
 * siembra. Valida con el esquema del feature, guarda con `POST /crops` y
 * confirma el alta en un diálogo.
 */
import { useMemo, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import {
    createCropSchema,
    formatCoordinates,
    formatCropDate,
    formatPlantingDateInput,
    parsePlantingDate,
    useCreateCrop,
    useCropTypes,
} from '@agrodoc/features';
import { Button, FormField, Icon, Text, useTheme } from '@agrodoc/ui';
import { getCurrentCoordinates } from '../../config/location';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropFormPage.styles';

/**
 * @param {object} crop Cultivo recién creado.
 * @param {string|null} typeName Tipo elegido en el formulario.
 * @param {() => void} onOpenCrops Vuelve a «Mis Cultivos».
 * @param {(crop: object) => void} onOpenDetail Abre el detalle del cultivo.
 */
function SavedDialog({ visible, crop, typeName, onOpenCrops, onOpenDetail }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onOpenCrops}
        >
            <View style={styles.backdrop}>
                <View
                    testID="crop-saved-dialog"
                    accessibilityViewIsModal
                    style={styles.dialog}
                >
                    {crop ? (
                        <>
                            <View style={styles.successIcon}>
                                <Icon
                                    name="check"
                                    size={theme.typography.fontSize.xxl}
                                    color={theme.colors.textOnPrimary}
                                />
                            </View>

                            <Text variant="title" color="primary" align="center">
                                Cultivo Guardado
                            </Text>
                            <Text color="notselected" align="center">
                                El lote ha sido registrado correctamente
                            </Text>

                            <View style={styles.ticket}>
                                <Text variant="label" color="notselected">
                                    ID DEL CULTIVO
                                </Text>
                                <Text variant="subtitle">
                                    #{crop.id.slice(0, 8).toUpperCase()}
                                </Text>

                                <View style={styles.divider} />

                                <Text variant="label" color="notselected">
                                    NOMBRE DEL LOTE
                                </Text>
                                <Text variant="subtitle">{crop.name}</Text>

                                <View style={styles.summary}>
                                    <View style={styles.summaryItem}>
                                        <Text
                                            variant="label"
                                            color="notselected"
                                        >
                                            FECHA DE SIEMBRA
                                        </Text>
                                        <Text>
                                            {crop.planted_on
                                                ? formatCropDate(
                                                      crop.planted_on
                                                  )
                                                : 'Sin fecha'}
                                        </Text>
                                    </View>
                                    <View style={styles.summaryItem}>
                                        <Text
                                            variant="label"
                                            color="notselected"
                                        >
                                            TIPO DE CULTIVO
                                        </Text>
                                        <Text>{typeName ?? 'Sin tipo'}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.dialogActions}>
                                <Button
                                    title="Mis Cultivos"
                                    onPress={onOpenCrops}
                                />
                                <Button
                                    title="Ver Detalles Del Cultivo"
                                    variant="outline"
                                    onPress={() => onOpenDetail(crop)}
                                />
                            </View>
                        </>
                    ) : null}
                </View>
            </View>
        </Modal>
    );
}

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
    const [pickerOpen, setPickerOpen] = useState(false);
    const [locationError, setLocationError] = useState(null);
    const [savedCrop, setSavedCrop] = useState(null);

    // La fecha es opcional en el contrato; si se escribe, debe ser real.
    const plantedOnIso = plantedOn.trim() ? parsePlantingDate(plantedOn) : null;
    const hasInvalidDate = plantedOn.trim().length > 0 && !plantedOnIso;

    // El alta exige lote, tipo y coordenadas (el backend no acepta sin ellas).
    const canSave =
        Boolean(name.trim()) &&
        Boolean(cropType) &&
        Boolean(coordinates) &&
        !hasInvalidDate;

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
        <FarmerLayout onBack={() => navigate(ROUTES.farmerCrops)}>
            <View style={styles.heading}>
                <Text variant="title" color="primary">
                    Registrar Cultivo
                </Text>
                <Text variant="body" color="notselected">
                    Completa los detalles para dar de alta un nuevo lote en el
                    sistema.
                </Text>
            </View>

            <View style={styles.grid}>
                <View style={styles.card}>
                    <FormField
                        label="Nombre Del Lote"
                        placeholder="Ej. Lote Norte 05"
                        value={name}
                        onChangeText={setName}
                        autoCapitalize="words"
                    />

                    <View style={styles.field}>
                        <Text variant="label" color="text">
                            Tipo De Cultivo
                        </Text>
                        <Pressable
                            onPress={() => setPickerOpen((open) => !open)}
                            accessibilityRole="button"
                            accessibilityLabel="Tipo De Cultivo"
                            accessibilityState={{ expanded: pickerOpen }}
                            style={({ pressed }) => [
                                styles.select,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text
                                color={cropType ? 'text' : 'notselected'}
                                numberOfLines={1}
                            >
                                {cropType?.name_es ?? 'Seleccionar cultivo'}
                            </Text>
                            <Icon
                                name={pickerOpen ? 'chevronUp' : 'chevronDown'}
                                size={theme.typography.fontSize.sm}
                                color={theme.colors.notselected}
                            />
                        </Pressable>

                        {/* Desplegable: la lista se abre debajo del campo. */}
                        {pickerOpen ? (
                            <View style={styles.dropdown}>
                                {cropTypes.isPending ? (
                                    <Text
                                        variant="caption"
                                        color="notselected"
                                        style={styles.dropdownMessage}
                                    >
                                        Cargando tipos de cultivo…
                                    </Text>
                                ) : null}

                                {cropTypes.isError ? (
                                    <View style={styles.dropdownMessage}>
                                        <Text variant="caption" color="danger">
                                            No se pudo cargar el catálogo de
                                            cultivos.
                                        </Text>
                                        <Text
                                            variant="link"
                                            onPress={() => cropTypes.refetch()}
                                        >
                                            Reintentar
                                        </Text>
                                    </View>
                                ) : null}

                                {cropTypes.isSuccess &&
                                (cropTypes.data?.length ?? 0) === 0 ? (
                                    <Text
                                        variant="caption"
                                        color="notselected"
                                        style={styles.dropdownMessage}
                                    >
                                        No hay tipos de cultivo registrados en
                                        el servidor.
                                    </Text>
                                ) : null}

                                {(cropTypes.data ?? []).map((type) => (
                                    <Pressable
                                        key={type.id}
                                        accessibilityRole="button"
                                        accessibilityLabel={type.name_es}
                                        onPress={() => {
                                            setCropType(type);
                                            setPickerOpen(false);
                                        }}
                                        style={({ pressed }) => [
                                            styles.option,
                                            (pressed ||
                                                cropType?.id === type.id) &&
                                                styles.optionSelected,
                                        ]}
                                    >
                                        <Text>{type.name_es}</Text>
                                        {cropType?.id === type.id ? (
                                            <Icon
                                                name="check"
                                                size={
                                                    theme.typography.fontSize
                                                        .base
                                                }
                                                color={theme.colors.primary}
                                            />
                                        ) : null}
                                    </Pressable>
                                ))}
                            </View>
                        ) : null}
                    </View>

                    <FormField
                        label="Fecha De Siembra"
                        placeholder="MM/DD/YYYY"
                        value={plantedOn}
                        onChangeText={(text) =>
                            setPlantedOn(formatPlantingDateInput(text))
                        }
                        keyboardType="number-pad"
                        maxLength={10}
                        helperText="Solo números; las barras se agregan solas"
                        error={
                            hasInvalidDate
                                ? 'Escribe una fecha válida.'
                                : undefined
                        }
                    />
                </View>

                <View style={styles.sideColumn}>
                    <View style={styles.card}>
                        <Text variant="subtitle">Ubicación</Text>

                        {/* Sin mapa: las coordenadas son la única fuente del backend. */}
                        <View style={styles.map}>
                            <Icon
                                name="geoAlt"
                                size={theme.typography.fontSize.xxxl}
                                color={theme.colors.primary}
                            />
                            <Text variant="caption" color="notselected">
                                {coordinates
                                    ? formatCoordinates(coordinates)
                                    : 'Sin ubicación seleccionada'}
                            </Text>
                        </View>

                        <Button
                            title="Obtener Ubicación Actual"
                            variant="outline"
                            icon={
                                <Icon
                                    name="geoAlt"
                                    size={theme.typography.fontSize.base}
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
            </View>

            <SavedDialog
                visible={Boolean(savedCrop)}
                crop={savedCrop}
                typeName={cropType?.name_es}
                onOpenCrops={() => navigate(ROUTES.farmerCrops)}
                onOpenDetail={(crop) =>
                    navigate(`${ROUTES.farmerCrops}/${crop.id}`)
                }
            />
        </FarmerLayout>
    );
}
