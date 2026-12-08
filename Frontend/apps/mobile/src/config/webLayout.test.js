import { Platform } from 'react-native';
import { WEB_MAX_WIDTH, webContentStyle, webRootStyle } from './webLayout';

describe('webLayout', () => {
    it('fija el ancho máximo de escritorio en 480', () => {
        expect(WEB_MAX_WIDTH).toBe(480);
    });

    it('no aplica estilos web fuera de web', () => {
        // En el entorno de Jest, Platform.OS no es 'web'.
        expect(Platform.OS).not.toBe('web');
        expect(webRootStyle).toBeNull();
        expect(webContentStyle).toBeNull();
    });
});
