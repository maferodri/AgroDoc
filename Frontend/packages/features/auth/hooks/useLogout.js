/**
 * Documento: hook de cierre de sesión.
 * Revoca el token en el backend y limpia siempre el estado local, incluso si
 * la red falla, para no dejar una sesión a medias.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteDeviceToken, logoutUser } from '../api/authApi.js';
import { useAuthStore } from '../store/authStore.js';
import { authKeys } from './queryKeys.js';

export function useLogout() {
    const clearSession = useAuthStore((state) => state.clearSession);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const { accessToken, refreshToken, deviceToken } =
                useAuthStore.getState();

            if (!refreshToken) {
                return;
            }

            // El token del dispositivo se borra antes de revocar la sesión; si
            // falla, igual se cierra sesión para no dejar el estado a medias.
            if (deviceToken) {
                await deleteDeviceToken(
                    { token: deviceToken },
                    { accessToken }
                ).catch(() => {});
            }

            await logoutUser({ accessToken, refreshToken });
        },
        onSettled: () => {
            clearSession();
            queryClient.removeQueries({ queryKey: authKeys.all });
        },
    });
}
