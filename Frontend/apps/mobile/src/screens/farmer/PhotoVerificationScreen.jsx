/**
 * Documento: verificación de la foto (móvil).
 * Se abre después de capturar una imagen. Muestra el encabezado con regreso,
 * el organismo de verificación y la barra de navegación inferior. Al continuar
 * clasifica la foto con `/detection/predict` (sin guardar) y muestra el progreso
 * en un modal; el cultivo se elige después, en la pantalla de resultado.
 */
import { useMemo, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { usePredictImage } from '@agrodoc/features';
import { useTheme } from '@agrodoc/ui';
import { validatePhotoFile } from '@agrodoc/utils';
import { FadeView } from '../../components/FadeView/FadeView';
import { AnalysisModal } from '../../components/AnalysisModal';
import { BottomNav } from '../../components/BottomNav';
import { PhotoVerification } from '../../components/PhotoVerification';
import { TopBar } from '../../components/TopBar';
import { pickGalleryPhoto } from '../../config/gallery';
import { toPhotoPart } from '../../config/photoPart';
import { getStyles } from './PhotoVerificationScreen.styles';

/**
 * @param {object} photo Fuente de la imagen capturada.
 * @param {() => void} onBack Vuelve a la pantalla anterior.
 * @param {() => void} [onRetake] Vuelve a la cámara.
 * @param {(photo: object) => void} [onReplace] Reemplaza la foto con otra de la galería.
 * @param {(prediction: object, image: File|Blob) => void} [onAnalyzed] Abre el resultado.
 * @param {(key: string) => void} [onNavigate] Cambia de sección desde la barra inferior.
 */
export default function PhotoVerificationScreen({
    photo,
    onBack,
    onRetake,
    onReplace,
    onAnalyzed,
    onNavigate,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const predict = usePredictImage();
    const [analysisStatus, setAnalysisStatus] = useState(null);
    const [prediction, setPrediction] = useState(null);
    const [photoPart, setPhotoPart] = useState(null);

    // Clasifica la foto y refleja el resultado en el modal de estado.
    const handleContinue = async () => {
        try {
            const file = await toPhotoPart(photo);
            const photoError = validatePhotoFile(file);

            if (photoError) {
                Alert.alert('Foto no válida', photoError);
                return;
            }

            // Se reutiliza al guardar en `POST /diagnoses`, sin releer la foto.
            setPhotoPart(file);
            setAnalysisStatus('loading');
            predict.mutate(
                { file },
                {
                    onSuccess: (result) => {
                        setPrediction(result);
                        setAnalysisStatus('success');
                    },
                    onError: (error) => {
                        setAnalysisStatus(null);
                        Alert.alert(
                            'No se pudo analizar la foto',
                            error.message
                        );
                    },
                }
            );
        } catch (error) {
            setAnalysisStatus(null);
            Alert.alert('No se pudo analizar la foto', error.message);
        }
    };

    // Cierra el modal y pasa la predicción y la foto a la pantalla de resultados.
    const handleResult = () => {
        if (!prediction || !photoPart) {
            return;
        }

        setAnalysisStatus(null);
        onAnalyzed?.(prediction, photoPart);
    };

    // Solo web: abre el selector de archivos y reemplaza la foto actual.
    const handleGallery = async () => {
        const picked = await pickGalleryPhoto();

        if (picked) {
            onReplace?.(picked);
        }
    };

    return (
        <View style={styles.screen}>
            <TopBar
                title="Análisis"
                leftAction={{
                    icon: 'chevronLeft',
                    label: 'Regresar',
                    onPress: onBack,
                }}
            />

            <FadeView>
                <View style={styles.content}>
                    <PhotoVerification
                        photo={photo}
                        onRetake={onRetake}
                        onContinue={handleContinue}
                        // La galería solo existe en web (input de archivo).
                        galleryDisabled={Platform.OS !== 'web'}
                        onGallery={handleGallery}
                    />
                </View>
            </FadeView>

            <BottomNav
                activeKey="home"
                onSelect={onNavigate}
                onCapture={onRetake}
            />

            <AnalysisModal
                visible={analysisStatus !== null}
                status={analysisStatus}
                onContinue={handleResult}
            />
        </View>
    );
}
