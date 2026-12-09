/**
 * Documento: página de cultivos del agricultor (web).
 * Lista los cultivos reales de `GET /crops` con la barra lateral del portal,
 * abre el alta desde «Nuevo Lote» y el detalle al tocar una tarjeta. La tarjeta
 * solo muestra los campos que el backend devuelve.
 */
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { getCropSubtitle, getCropType, useCrops, useCropTypes } from '@agrodoc/features';
import { Button, CropCard, Text, useTheme } from '@agrodoc/ui';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropsPage.styles';

export default function CropsPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const cropsQuery = useCrops();
    const cropTypes = useCropTypes();
    const crops = cropsQuery.data ?? [];

    return (
        <FarmerLayout onBack={() => navigate(ROUTES.farmerLobby)}>
            <View style={styles.heading}>
                <View style={styles.headingText}>
                    <Text variant="title" color="primary">
                        Mis Cultivos
                    </Text>
                    <Text variant="body" color="notselected">
                        Supervisa el estado fenológico, requerimientos hídricos
                        y salud de tus lotes en tiempo real.
                    </Text>
                </View>

                <Button
                    title="Nuevo Lote"
                    onPress={() => navigate(ROUTES.farmerCropsNew)}
                />
            </View>

            {cropsQuery.isLoading ? (
                <Text color="notselected">Cargando cultivos…</Text>
            ) : null}

            {cropsQuery.isError ? (
                <Text color="danger">No se pudieron cargar tus cultivos.</Text>
            ) : null}

            {cropsQuery.isSuccess && crops.length === 0 ? (
                <Text color="notselected">
                    Aún no tienes cultivos registrados.
                </Text>
            ) : null}

            <View style={styles.list} testID="crops-list">
                {crops.map((crop) => {
                    const cropType = getCropType(crop, cropTypes.data ?? []);

                    return (
                        <Pressable
                            key={crop.id}
                            onPress={() =>
                                navigate(`${ROUTES.farmerCrops}/${crop.id}`)
                            }
                            accessibilityRole="button"
                            accessibilityLabel={`Ver ${crop.name}`}
                            style={({ pressed }) => pressed && styles.pressed}
                        >
                            <CropCard
                                name={crop.name}
                                subtitle={getCropSubtitle(crop)}
                                typeName={cropType?.name_es}
                                typeCode={cropType?.code}
                            />
                        </Pressable>
                    );
                })}
            </View>
        </FarmerLayout>
    );
}
