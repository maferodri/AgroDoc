/**
 * Documento: configuración base de Jest para la app móvil.
 * Las pruebas usan React Native Testing Library con el preset jest-expo.
 */
jest.mock('react-native-maps', () => {
    const React = require('react');
    const { View } = require('react-native');

    // MapView falso: expone `animateToRegion` para zoom y recentrado.
    const MapView = React.forwardRef(function MapViewMock(props, ref) {
        React.useImperativeHandle(ref, () => ({
            animateToRegion: jest.fn(),
        }));

        return React.createElement(View, { testID: 'map-view', ...props });
    });

    function Marker(props) {
        return React.createElement(View, { testID: 'map-marker', ...props });
    }

    return { __esModule: true, default: MapView, Marker };
});
