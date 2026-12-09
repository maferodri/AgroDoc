/**
 * Documento: resultado del diagnóstico (móvil).
 * Recibe la predicción de `/detection/predict` (sin guardar), pide el cultivo
 * al que pertenece la foto y recién entonces llama a `POST /diagnoses`. Tras
 * guardar muestra el detalle con tratamientos y, si la confianza fue alta,
 * permite enviar el caso a un agrónomo manualmente.
 */
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import {
    diagnosisPercent,
    getCropSubtitle,
    humanizeLabel,
    useCrops,
    useCreateDiagnosis,
} from '@agrodoc/features';
import {
    Button,
    Callout,
    ConfidenceBar,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { requiresAgronomist } from '@agrodoc/utils';
import { FadeView } from '../../components/FadeView/FadeView';
import { BottomNav } from '../../components/BottomNav';
import { DiagnosisDetail } from '../../components/DiagnosisDetail';
import { DiagnosisInfo } from '../../components/DiagnosisInfo';
import { FarmerConsultation } from '../../components/FarmerConsultation';
import { SendToAgronomist } from '../../components/SendToAgronomist';
import { TopBar } from '../../components/TopBar';
import { safeAreaBottom } from '../../config/webLayout';
import { getStyles } from './DiagnosisResultScreen.styles';

/**
 * @param {object} photo Fuente de la imagen capturada.
 * @param {File|Blob} image Foto ya preparada para el envío multipart.
 * @param {{label: string, confidence: number, confidence_percent?: number}} prediction
 *   Resultado de `/detection/predict`.
 * @param {() => void} onBack Vuelve al inicio.
 * @param {() => void} [onCapture] Abre la cámara para un nuevo análisis.
 * @param {(key: string) => void} [onNavigate] Cambia de sección desde la barra inferior.
 */
export default function DiagnosisResultScreen({
    photo,
    image,
    prediction,
    onBack,
    onCapture,
    onNavigate,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropsQuery = useCrops();
    const createDiagnosis = useCreateDiagnosis();
    const [selectedCropId, setSelectedCropId] = useState(null);
    const [pickerOpen, setPickerOpen] = useState(false);
    const [savedDiagnosis, setSavedDiagnosis] = useState(null);

    const crops = cropsQuery.data ?? [];
    const selectedCrop = crops.find((crop) => crop.id === selectedCropId);
    const percent =
        prediction.confidence_percent ?? diagnosisPercent(prediction.confidence);
    const lowConfidence = requiresAgronomist(percent);

    // Una vez elegido el cultivo, la foto se persiste con `POST /diagnoses`.
    const handleSave = () => {
        if (!selectedCropId || !image) {
            return;
        }

        createDiagnosis.mutate(
            { cropId: selectedCropId, image },
            { onSuccess: (diagnosis) => setSavedDiagnosis(diagnosis) }
        );
    };

    return (
        <View style={styles.screen}>
            <TopBar
                title="Diagnóstico"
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
                <ScrollView contentContainerStyle={styles.content}>
                    <Text
                        variant="subtitle"
                        color="primary"
                        style={styles.heading}
                    >
                        Resultado Del Diagnóstico
                    </Text>

                    {savedDiagnosis ? (
                        <>
                            <Callout message="Diagnóstico guardado en tu historial." />
                            <DiagnosisDetail
                                diagnosis={savedDiagnosis}
                                photo={photo}
                                action={
                                    savedDiagnosis.consultation_id ? (
                                        <FarmerConsultation
                                            consultationId={
                                                savedDiagnosis.consultation_id
                                            }
                                        />
                                    ) : (
                                        <SendToAgronomist
                                            diagnosis={savedDiagnosis}
                                            onSent={(consultation) =>
                                                setSavedDiagnosis((current) => ({
                                                    ...current,
                                                    consultation_id:
                                                        consultation.id,
                                                }))
                                            }
                                        />
                                    )
                                }
                            />
                            <Button
                                title="Ver historial"
                                variant="outline"
                                fullWidth
                                onPress={() => onNavigate?.('history')}
                            />
                            <Button
                                title="Analizar otra foto"
                                variant="ghost"
                                fullWidth
                                onPress={onCapture}
                            />
                        </>
                    ) : (
                        <>
                            <View style={styles.photo}>
                                <DiagnosisInfo
                                    photo={photo}
                                    pestName={humanizeLabel(prediction.label)}
                                    confidence={percent}
                                />
                            </View>

                            <ConfidenceBar value={percent} />

                            {lowConfidence ? (
                                <Callout message="Confianza baja: al guardar, el caso se enviará automáticamente a un agrónomo." />
                            ) : null}

                            <View style={styles.field}>
                                <Text variant="label" color="text">
                                    ¿A qué cultivo pertenece?
                                </Text>
                                <Pressable
                                    onPress={() => setPickerOpen(true)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Elegir cultivo"
                                    style={({ pressed }) => [
                                        styles.select,
                                        pressed && styles.pressed,
                                    ]}
                                >
                                    <Text
                                        color={
                                            selectedCrop ? 'text' : 'notselected'
                                        }
                                        numberOfLines={1}
                                        style={styles.selectText}
                                    >
                                        {selectedCrop
                                            ? `${selectedCrop.name} · ${getCropSubtitle(selectedCrop)}`
                                            : 'Seleccionar cultivo'}
                                    </Text>
                                    <Icon
                                        name="chevronDown"
                                        size={theme.typography.fontSize.sm}
                                        color={theme.colors.notselected}
                                    />
                                </Pressable>

                                {cropsQuery.isSuccess && crops.length === 0 ? (
                                    <Text variant="caption" color="danger">
                                        Aún no tienes cultivos. Registra uno antes
                                        de guardar el diagnóstico.
                                    </Text>
                                ) : null}
                            </View>

                            <Button
                                title="Guardar diagnóstico"
                                fullWidth
                                disabled={!selectedCropId}
                                loading={createDiagnosis.isPending}
                                onPress={handleSave}
                            />

                            {createDiagnosis.error ? (
                                <Text variant="caption" color="danger">
                                    {createDiagnosis.error.message}
                                </Text>
                            ) : null}
                        </>
                    )}
                </ScrollView>
            </FadeView>

            <BottomNav
                activeKey="home"
                onSelect={onNavigate}
                onCapture={onCapture}
            />

            {/* Selector en hoja inferior: evita que el menú se corte. */}
            <Modal
                visible={pickerOpen}
                transparent
                animationType="slide"
                onRequestClose={() => setPickerOpen(false)}
            >
                <View style={styles.backdrop}>
                    <View
                        style={[
                            styles.sheet,
                            { paddingBottom: safeAreaBottom + theme.spacing.md },
                        ]}
                    >
                        <Text variant="subtitle" color="primary">
                            ¿A qué cultivo pertenece?
                        </Text>

                        <ScrollView style={styles.sheetList}>
                            {cropsQuery.isLoading ? (
                                <Text color="notselected">
                                    Cargando cultivos…
                                </Text>
                            ) : null}

                            {crops.map((crop) => (
                                <Pressable
                                    key={crop.id}
                                    accessibilityRole="button"
                                    accessibilityLabel={crop.name}
                                    onPress={() => {
                                        setSelectedCropId(crop.id);
                                        setPickerOpen(false);
                                    }}
                                    style={({ pressed }) => [
                                        styles.option,
                                        (pressed ||
                                            selectedCropId === crop.id) &&
                                            styles.optionSelected,
                                    ]}
                                >
                                    <View style={styles.optionText}>
                                        <Text>{crop.name}</Text>
                                        <Text
                                            variant="caption"
                                            color="notselected"
                                        >
                                            {getCropSubtitle(crop)}
                                        </Text>
                                    </View>
                                    {selectedCropId === crop.id ? (
                                        <Icon
                                            name="check"
                                            size={
                                                theme.typography.fontSize.base
                                            }
                                            color={theme.colors.primary}
                                        />
                                    ) : null}
                                </Pressable>
                            ))}
                        </ScrollView>

                        <Button
                            title="Cancelar"
                            variant="outline"
                            fullWidth
                            onPress={() => setPickerOpen(false)}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
}
