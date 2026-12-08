/**
 * Documento: diálogo para completar el perfil de un nuevo agrónomo (solo web).
 * Se abre después de promover una cuenta y permite dejar los campos vacíos.
 * Es presentacional: los valores se envían por `onSave`.
 */
import { useMemo, useState } from 'react';
import { Modal, View } from 'react-native';
import { Button, FormField, Text, useTheme } from '@agrodoc/ui';
import { getStyles } from './AgronomistProfileDialog.styles';

/**
 * @param {boolean} visible Controla la apertura del diálogo.
 * @param {object} [user] Usuario recién promovido a agrónomo.
 * @param {boolean} [loading] Deshabilita las acciones mientras se guarda.
 * @param {string} [error] Error de la última acción.
 * @param {(profile: {specialty: string, license_number: string}) => void} [onSave] Guarda el perfil.
 * @param {() => void} [onCancel] Cierra sin guardar (perfil incompleto).
 */
export function AgronomistProfileDialog({
    visible,
    user,
    loading = false,
    error,
    onSave,
    onCancel,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [specialty, setSpecialty] = useState('');
    const [licenseNumber, setLicenseNumber] = useState('');

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onCancel}
        >
            <View style={styles.backdrop}>
                <View
                    testID="agronomist-profile-dialog"
                    accessibilityViewIsModal
                    style={styles.card}
                >
                    <View style={styles.header}>
                        <Text style={styles.title}>Perfil de agrónomo</Text>
                        <Text style={styles.subtitle}>
                            Completa el perfil de {user?.full_name ?? 'la cuenta'}.
                            Puedes dejarlo vacío y completarlo después.
                        </Text>
                    </View>

                    <View style={styles.body}>
                        {error ? <Text color="danger">{error}</Text> : null}

                        <FormField
                            label="Especialidad"
                            placeholder="Ej. Fitopatología"
                            value={specialty}
                            onChangeText={setSpecialty}
                        />

                        <FormField
                            label="Número de colegiación"
                            placeholder="Ej. AGR-1234"
                            value={licenseNumber}
                            onChangeText={setLicenseNumber}
                        />
                    </View>

                    <View style={styles.footer}>
                        <Button
                            title="Omitir"
                            variant="outline"
                            onPress={onCancel}
                            disabled={loading}
                        />
                        <Button
                            title="Guardar perfil"
                            variant="primary"
                            loading={loading}
                            onPress={() =>
                                onSave?.({
                                    specialty,
                                    license_number: licenseNumber,
                                })
                            }
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}
