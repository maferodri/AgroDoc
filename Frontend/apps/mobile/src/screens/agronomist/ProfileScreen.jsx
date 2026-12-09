/**
 * Documento: perfil del agrónomo (móvil).
 * Muestra y edita la especialidad, la licencia y la disponibilidad con
 * `GET/PATCH /agronomists/me`. La barra superior y la inferior las aporta
 * `AgronomistNavigator`.
 */
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
    useAgronomistProfile,
    useUpdateAgronomistProfile,
} from '@agrodoc/features';
import {
    Badge,
    Button,
    Checkbox,
    FormField,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { FadeView } from '../../components/FadeView/FadeView';
import { getStyles } from './agronomistStyles';

/**
 * Formulario del perfil. Se monta cuando el perfil ya llegó para que los campos
 * nazcan con los valores del backend.
 */
function ProfileForm({ account, profile, saving, error, onSave }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [specialty, setSpecialty] = useState(profile?.specialty ?? '');
    const [licenseNumber, setLicenseNumber] = useState(
        profile?.license_number ?? ''
    );
    const isAvailable = profile?.is_available ?? false;

    return (
        <FadeView>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.section}>
                    <View style={styles.headerRow}>
                        <View style={styles.headerText}>
                            <Text variant="subtitle">
                                {account?.full_name ?? 'Agrónomo'}
                            </Text>
                            <Text variant="caption" color="notselected">
                                {account?.email ?? '—'}
                            </Text>
                        </View>
                        <Badge variant={isAvailable ? 'healthy' : 'inactive'}>
                            {isAvailable ? 'DISPONIBLE' : 'NO DISPONIBLE'}
                        </Badge>
                    </View>

                    <FormField
                        label="Especialidad"
                        placeholder="P. ej. Fitopatología"
                        accessibilityLabel="Especialidad"
                        value={specialty}
                        onChangeText={setSpecialty}
                    />

                    <FormField
                        label="Licencia"
                        placeholder="P. ej. AGR-1234"
                        accessibilityLabel="Licencia"
                        value={licenseNumber}
                        onChangeText={setLicenseNumber}
                    />

                    <View style={styles.availabilityRow}>
                        <Checkbox
                            checked={isAvailable}
                            disabled={saving}
                            accessibilityLabel="Disponible para nuevas consultas"
                            onPress={() =>
                                onSave({ is_available: !isAvailable })
                            }
                        />
                        <Text variant="body">Disponible para nuevas consultas</Text>
                    </View>

                    {error ? <Text color="danger">{error}</Text> : null}

                    <Button
                        title="Guardar cambios"
                        loading={saving}
                        onPress={() =>
                            onSave({
                                specialty,
                                license_number: licenseNumber,
                            })
                        }
                    />
                </View>
            </ScrollView>
        </FadeView>
    );
}

export default function ProfileScreen() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const query = useAgronomistProfile();
    const update = useUpdateAgronomistProfile();

    if (query.isLoading) {
        return (
            <View style={styles.content}>
                <Text color="notselected">Cargando perfil…</Text>
            </View>
        );
    }

    if (query.isError) {
        return (
            <View style={styles.content}>
                <Text color="danger">No se pudo cargar el perfil.</Text>
            </View>
        );
    }

    return (
        <ProfileForm
            account={query.data}
            profile={query.data?.profile}
            saving={update.isPending}
            error={update.error?.message}
            onSave={(changes) => update.mutate(changes)}
        />
    );
}
