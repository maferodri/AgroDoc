/**
 * Documento: página de cultivos del agricultor (web).
 * Lista los cultivos reales de `GET /crops` con la barra lateral del portal.
 * La tarjeta solo muestra los campos que el backend devuelve.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import {
    getCropSubtitle,
    useAuth,
    useCrops,
    useLogout,
} from '@agrodoc/features';
import {
    Avatar,
    Button,
    CropCard,
    Icon,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { SidebarNav } from '../../components/SidebarNav';
import { ROUTES } from '../../router/routes';
import { getStyles } from './CropsPage.styles';

/** Secciones del portal que aún no tienen pantalla. */
const DISABLED_KEYS = ['queries', 'payments', 'settings', 'premium'];

export default function CropsPage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { user } = useAuth();
    const logout = useLogout();
    const cropsQuery = useCrops();
    const crops = cropsQuery.data ?? [];

    return (
        <View style={styles.screen}>
            <View style={styles.sidebar}>
                <SidebarNav
                    activeKey="crops"
                    disabledKeys={DISABLED_KEYS}
                    onSelect={(key) => {
                        if (key === 'home') {
                            navigate(ROUTES.farmerLobby);
                        }

                        if (key === 'history') {
                            navigate(ROUTES.farmerHistory);
                        }
                    }}
                    onLogout={() => logout.mutate()}
                />
            </View>

            <ScrollView
                style={styles.main}
                contentContainerStyle={styles.content}
            >
                <View style={styles.topBar}>
                    <Pressable
                        onPress={() => navigate(ROUTES.farmerLobby)}
                        accessibilityRole="button"
                        accessibilityLabel="Regresar"
                        style={({ pressed }) => [
                            styles.iconButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Icon
                            name="chevronLeft"
                            size={theme.typography.fontSize.xl}
                            color={theme.colors.primary}
                        />
                    </Pressable>

                    <View style={styles.account}>
                        <Pressable
                            disabled
                            accessibilityRole="button"
                            accessibilityLabel="Notificaciones"
                            accessibilityState={{ disabled: true }}
                            style={styles.iconButton}
                        >
                            <Icon
                                name="bell"
                                size={theme.typography.fontSize.lg}
                                color={theme.colors.notselected}
                            />
                        </Pressable>
                        <Avatar
                            name={user?.full_name}
                            size="sm"
                            variant="ring"
                            accessibilityLabel={`Avatar de ${user?.full_name ?? 'Agricultor'}`}
                        />
                    </View>
                </View>

                <View style={styles.heading}>
                    <View style={styles.headingText}>
                        <Text variant="title" color="primary">
                            Mis Cultivos
                        </Text>
                        <Text variant="body" color="notselected">
                            Supervisa el estado fenológico, requerimientos
                            hídricos y salud de tus lotes en tiempo real.
                        </Text>
                    </View>

                    {/* El registro de lotes se habilita en la siguiente épica. */}
                    <Button title="Nuevo Lote" disabled />
                </View>

                {cropsQuery.isLoading ? (
                    <Text color="notselected">Cargando cultivos…</Text>
                ) : null}

                {cropsQuery.isError ? (
                    <Text color="danger">
                        No se pudieron cargar tus cultivos.
                    </Text>
                ) : null}

                {cropsQuery.isSuccess && crops.length === 0 ? (
                    <Text color="notselected">
                        Aún no tienes cultivos registrados.
                    </Text>
                ) : null}

                <View style={styles.list} testID="crops-list">
                    {crops.map((crop) => (
                        <CropCard
                            key={crop.id}
                            name={crop.name}
                            subtitle={getCropSubtitle(crop)}
                        />
                    ))}
                </View>
            </ScrollView>
        </View>
    );
}
