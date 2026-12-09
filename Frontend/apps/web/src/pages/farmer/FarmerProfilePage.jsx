/**
 * Documento: perfil del agricultor (web).
 * Vista de solo lectura con los datos de la cuenta que devuelve `/users/me`;
 * se abre desde el avatar de la topbar. Las acciones (cerrar sesión, ajustes)
 * viven en la barra lateral del portal.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { useAuth, useCurrentUser, LogoutButton } from '@agrodoc/features';
import { Avatar, Badge, Text, useTheme } from '@agrodoc/ui';
import { FarmerLayout } from '../../layouts/FarmerLayout';
import { ROUTES } from '../../router/routes';
import { getStyles } from './FarmerProfilePage.styles';

/** Etiqueta legible para el rol que devuelve el backend. */
const ROLE_LABELS = {
    farmer: 'Agricultor',
    agronomist: 'Agrónomo',
    admin: 'Administrador',
};

export default function FarmerProfilePage() {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const navigate = useNavigate();
    const { user } = useAuth();
    // Refresca el perfil al abrir la pantalla y detecta tokens vencidos.
    const { isError } = useCurrentUser();

    return (
        <FarmerLayout
            activeKey="profile"
            onBack={() => navigate(ROUTES.farmerLobby)}
        >
            <View style={styles.heading}>
                <Text variant="title" color="primary">
                    Mi Perfil
                </Text>
                <Text variant="body" color="notselected">
                    Los datos de la cuenta con la que iniciaste sesión.
                </Text>
            </View>

            <View style={styles.card} testID="farmer-profile">
                <View style={styles.header}>
                    <Avatar
                        name={user?.full_name}
                        size="xl"
                        variant="ring"
                        accessibilityLabel={`Avatar de ${user?.full_name ?? 'Agricultor'}`}
                    />
                    <View style={styles.identity}>
                        <Text variant="subtitle">
                            {user?.full_name ?? 'Agricultor'}
                        </Text>
                        <Badge variant={user?.role ?? 'farmer'}>
                            {ROLE_LABELS[user?.role] ?? 'Usuario'}
                        </Badge>
                    </View>
                </View>

                <View style={styles.field}>
                    <Text variant="label" color="notselected">
                        Correo
                    </Text>
                    <Text variant="body">{user?.email ?? '—'}</Text>
                </View>

                {isError ? (
                    <Text variant="caption" color="danger">
                        No se pudo actualizar tu perfil. Revisa tu conexión.
                    </Text>
                ) : null}
            </View>

            {/* Misma acción y confirmación que ofrece la barra lateral. */}
            <View style={styles.actions}>
                <LogoutButton label="Cerrar sesión" variant="danger" />
            </View>
        </FarmerLayout>
    );
}
