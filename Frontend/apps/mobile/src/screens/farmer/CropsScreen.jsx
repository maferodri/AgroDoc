/**
 * Documento: cultivos del agricultor (móvil).
 * Lista los cultivos reales de `GET /crops` con la barra superior, la barra
 * inferior, el alta desde el botón flotante y el detalle al tocar una tarjeta.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { getCropSubtitle, useCrops } from '@agrodoc/features';
import { CropCard, Icon, Text, useTheme } from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { BottomNav } from '../../components/BottomNav';
import { TopBar } from '../../components/TopBar';
import { getStyles } from './CropsScreen.styles';

/**
 * @param {() => void} onBack Vuelve al inicio.
 * @param {(key: string) => void} onNavigate Cambia de sección desde la barra inferior.
 * @param {() => void} onCapture Abre la cámara.
 * @param {() => void} [onNewCrop] Abre el formulario de alta.
 * @param {(crop: object) => void} [onOpenCrop] Abre el detalle de un cultivo.
 */
export default function CropsScreen({
    onBack,
    onNavigate,
    onCapture,
    onNewCrop,
    onOpenCrop,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const cropsQuery = useCrops();
    const crops = cropsQuery.data ?? [];
    const hasCrops = crops.length > 0;

    return (
        <View style={styles.screen}>
            <TopBar
                title="Cultivos"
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
                    {cropsQuery.isLoading ? (
                        <Text color="notselected">Cargando cultivos…</Text>
                    ) : null}

                    {cropsQuery.isError ? (
                        <Text color="danger">
                            No se pudieron cargar tus cultivos.
                        </Text>
                    ) : null}

                    {crops.map((crop) => (
                        <Pressable
                            key={crop.id}
                            onPress={() => onOpenCrop?.(crop)}
                            accessibilityRole="button"
                            accessibilityLabel={`Ver ${crop.name}`}
                            style={({ pressed }) => pressed && styles.pressed}
                        >
                            <CropCard
                                name={crop.name}
                                subtitle={getCropSubtitle(crop)}
                            />
                        </Pressable>
                    ))}

                    {cropsQuery.isSuccess ? (
                        <View style={styles.notice}>
                            <Text variant="body" color="primary">
                                {hasCrops
                                    ? 'No hay más cultivos registrados. Utiliza el botón posterior para agregar un nuevo registro a tu gestión.'
                                    : 'Aún no tienes cultivos registrados. Utiliza el botón + para agregar el primero.'}
                            </Text>
                        </View>
                    ) : null}
                </ScrollView>
            </FadeView>

            {/* Alta de lote: abre el formulario de registro. */}
            <Pressable
                onPress={onNewCrop}
                accessibilityRole="button"
                accessibilityLabel="Nuevo cultivo"
                style={({ pressed }) => [styles.fab, pressed && styles.pressed]}
            >
                <Icon
                    name="plus"
                    size={theme.typography.fontSize.xxl}
                    color={theme.colors.textOnPrimary}
                />
            </Pressable>

            <BottomNav
                activeKey="crops"
                onSelect={onNavigate}
                onCapture={onCapture}
            />
        </View>
    );
}
