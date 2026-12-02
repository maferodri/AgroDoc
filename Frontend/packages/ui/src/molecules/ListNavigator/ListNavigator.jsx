/**
 * Documento: molécula ListNavigator.
 * Navegación de una lista paginada: anterior, tres números de página que se
 * desplazan según la página actual y siguiente. El estado llega por props.
 */
import { useMemo } from 'react';
import { View } from 'react-native';
import { ListNavButton } from '../../atoms/ListNavButton/ListNavButton';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './ListNavigator.styles';

/**
 * Calcula la ventana de tres páginas visible alrededor de la actual.
 * La página actual queda en el centro cuando hay páginas suficientes.
 *
 * @param {number} page Página actual (1-based).
 * @param {number} totalPages Total de páginas.
 * @returns {number[]} Páginas visibles.
 */
export function getVisiblePages(page, totalPages) {
    const total = Math.max(1, totalPages);
    const size = Math.min(3, total);
    const start = Math.min(Math.max(page - 1, 1), Math.max(1, total - size + 1));

    return Array.from({ length: size }, (_, index) => start + index);
}

/**
 * @param {number} [page] Página actual (1-based).
 * @param {number} [totalPages] Total de páginas.
 * @param {(page: number) => void} [onChange] Cambia la página actual.
 */
export function ListNavigator({ page = 1, totalPages = 1, onChange }) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const current = Math.min(Math.max(page, 1), Math.max(1, totalPages));
    const pages = getVisiblePages(current, totalPages);

    return (
        <View
            testID="list-navigator"
            accessibilityRole="toolbar"
            accessibilityLabel="Paginación"
            style={styles.container}
        >
            <ListNavButton
                variant="previous"
                label="Anterior"
                disabled={current <= 1}
                onPress={() => onChange?.(current - 1)}
            />

            {pages.map((number) => (
                <ListNavButton
                    key={number}
                    label={String(number)}
                    active={number === current}
                    onPress={() => onChange?.(number)}
                />
            ))}

            <ListNavButton
                variant="next"
                label="Siguiente"
                disabled={current >= totalPages}
                onPress={() => onChange?.(current + 1)}
            />
        </View>
    );
}
