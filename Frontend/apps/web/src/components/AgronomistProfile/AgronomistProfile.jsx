/**
 * Documento: tarjeta del perfil del agrónomo (solo web).
 * Muestra y, para el propio agrónomo, permite editar la especialidad, la
 * licencia y la disponibilidad (`PATCH /agronomists/me`). Presentacional: los
 * datos y las acciones llegan por props.
 */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Checkbox, Input, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './AgronomistProfile.styles';

/**
 * @param {object} [account] Usuario agrónomo (`AgronomistUser`).
 * @param {object} [profile] Su perfil (`specialty`, `license_number`, `is_available`).
 * @param {boolean} [loading] Perfil cargando.
 * @param {boolean} [canEdit] Muestra los controles de edición (perfil propio).
 * @param {boolean} [saving] Guardado en curso.
 * @param {string} [error] Error de la última acción.
 * @param {(changes: object) => void} [onSave] Envía los campos cambiados.
 */
export function AgronomistProfile({
    account,
    profile,
    loading = false,
    canEdit = false,
    saving = false,
    error,
    onSave,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [specialty, setSpecialty] = useState(profile?.specialty ?? '');
    const [licenseNumber, setLicenseNumber] = useState(profile?.license_number ?? '');

    if (loading) {
        return (
            <View testID="agronomist-profile" style={styles.card}>
                <Text color="notselected">Cargando perfil…</Text>
            </View>
        );
    }

    const isAvailable = profile?.is_available ?? false;

    return (
        <View testID="agronomist-profile" style={styles.card}>
            <View style={styles.header}>
                <View style={styles.title}>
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

            {!canEdit ? (
                <View style={styles.grid}>
                    {[
                        ['Especialidad', profile?.specialty ?? 'Sin registrar'],
                        ['Licencia', profile?.license_number ?? 'Sin registrar'],
                    ].map(([label, value]) => (
                        <View key={label} style={styles.item}>
                            <Text variant="caption" color="notselected">
                                {label}
                            </Text>
                            <Text variant="body">{value}</Text>
                        </View>
                    ))}
                </View>
            ) : (
                <View style={styles.form}>
                    {error ? <Text color="danger">{error}</Text> : null}

                    <View style={styles.field}>
                        <Text variant="caption" color="notselected">
                            Especialidad
                        </Text>
                        <Input
                            value={specialty}
                            onChangeText={setSpecialty}
                            placeholder="P. ej. Fitopatología"
                            accessibilityLabel="Especialidad"
                        />
                    </View>

                    <View style={styles.field}>
                        <Text variant="caption" color="notselected">
                            Licencia
                        </Text>
                        <Input
                            value={licenseNumber}
                            onChangeText={setLicenseNumber}
                            placeholder="P. ej. AGR-1234"
                            accessibilityLabel="Licencia"
                        />
                    </View>

                    <View style={styles.availabilityRow}>
                        <Checkbox
                            checked={isAvailable}
                            disabled={saving}
                            accessibilityLabel="Disponible para nuevas consultas"
                            onPress={() => onSave?.({ is_available: !isAvailable })}
                        />
                        <Text variant="body">
                            Disponible para nuevas consultas
                        </Text>
                    </View>

                    <Button
                        title="Guardar cambios"
                        onPress={() =>
                            onSave?.({
                                specialty,
                                license_number: licenseNumber,
                            })
                        }
                        loading={saving}
                    />
                </View>
            )}
        </View>
    );
}
