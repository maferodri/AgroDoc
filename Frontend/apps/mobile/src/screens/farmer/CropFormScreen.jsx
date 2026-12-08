/**
 * Documento: alta de cultivo (móvil).
 * Formulario con lote, tipo de cultivo, ubicación por GPS y fecha de siembra.
 * Valida con el esquema del feature, guarda con `POST /crops` y confirma el
 * alta en una hoja inferior. Las coordenadas son obligatorias e inmutables.
 */
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import {
    createCropSchema,
    formatCoordinates,
    formatPlantingDateInput,
    parsePlantingDate,
    useCreateCrop,
    useCropTypes,
} from '@agrodoc/features';
import { Button, FormField, Icon, Text, useTheme } from '@agrodoc/ui';
import { TopBar } from '../../components/TopBar';
import { getCurrentCoordinates } from '../../config/location';
import { safeAreaBottom } from '../../config/webLayout';
import { getStyles } from './CropFormScreen.styles';

/**
 * Hoja inferior reutilizada por los tres diálogos de la pantalla.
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
    const [pickerOpen, setPickerOpen] = useState(false);
    const [permissionVisible, setPermissionVisible] = useState(false);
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
                                    No hay tipos de cultivo registrados en el
                                    servidor.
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
                                            size={theme.typography.fontSize.base}
                                            color={theme.colors.primary}
                                        />
                                    ) : null}
                                </Pressable>
                            ))}
                        </View>
                    ) : null}
                </View>

                <View style={styles.field}>
                    <Text variant="label" color="text">
                        Ubicación
                    </Text>
                    <View style={styles.locationCard}>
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

            <Sheet visible={Boolean(savedCrop)} onClose={onOpenCrops}>
                <View style={styles.sheetIcon}>
                    <Icon
                        name="check"
                        size={theme.typography.fontSize.xxl}
                        color={theme.colors.textOnPrimary}
                    />
                </View>
                <Text variant="title" color="primary" align="center">
                    Cultivo Guardado
                </Text>
                <Button
                    title="Mis Cultivos"
                    fullWidth
                    onPress={onOpenCrops}
                />
                <Button
                    title="Ver Detalles Del Cultivo"
                    variant="outline"
                    fullWidth
                    onPress={() => savedCrop && onOpenDetail(savedCrop)}
                />
            </Sheet>
        </View>
    );
}
