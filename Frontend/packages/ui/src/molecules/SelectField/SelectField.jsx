/**
 * Documento: molécula SelectField.
 * Selector desplegable reutilizable con etiqueta, estado de carga, error y
 * lista vacía. No conoce la API: recibe opciones y callbacks por props.
 */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '../../atoms/Icon/Icon';
import { Text } from '../../atoms/Text/Text';
import { useTheme } from '../../theme/useTheme';
import { getStyles } from './SelectField.styles';

/**
 * @param {string} [label] Etiqueta visible sobre el campo.
 * @param {string} [placeholder] Texto cuando no hay opción elegida.
 * @param {Array<{id: string|number, label: string}>} [options] Opciones de la lista.
 * @param {string|number|null} [selectedId] Id de la opción elegida.
 * @param {(option: object) => void} [onSelect] Recibe la opción completa.
 * @param {boolean} [loading] Muestra «Cargando…» al abrir la lista.
 * @param {boolean} [error] Muestra el mensaje de error y el reintento.
 * @param {() => void} [onRetry] Reintenta la carga del catálogo.
 * @param {boolean} [disabled] Bloquea el selector.
 */
export function SelectField({
    label,
    placeholder = 'Seleccionar',
    options = [],
    selectedId = null,
    onSelect,
    loading = false,
    error = false,
    onRetry,
    loadingText = 'Cargando opciones…',
    errorText = 'No se pudo cargar la lista.',
    retryLabel = 'Reintentar',
    emptyText = 'No hay opciones disponibles.',
    disabled = false,
}) {
    const theme = useTheme();
    const styles = useMemo(() => getStyles(theme), [theme]);
    const [open, setOpen] = useState(false);
    const selected = options.find((option) => option.id === selectedId);
    const expanded = open && !disabled;

    return (
        <View style={styles.container}>
            {label != null ? (
                <Text variant="label" color="text">
                    {label}
                </Text>
            ) : null}

            <Pressable
                onPress={() => setOpen((value) => !value)}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={label ?? placeholder}
                accessibilityState={{ expanded, disabled }}
                style={({ pressed }) => [
                    styles.select,
                    pressed && styles.pressed,
                    disabled && styles.disabled,
                ]}
            >
                <Text
                    color={selected ? 'text' : 'notselected'}
                    numberOfLines={1}
                >
                    {selected?.label ?? placeholder}
                </Text>
                <Icon
                    name={expanded ? 'chevronUp' : 'chevronDown'}
                    size={theme.typography.fontSize.sm}
                    color={theme.colors.notselected}
                />
            </Pressable>

            {/* Desplegable: se abre debajo del campo elegido. */}
            {expanded ? (
                <View style={styles.dropdown}>
                    {loading ? (
                        <Text
                            variant="caption"
                            color="notselected"
                            style={styles.message}
                        >
                            {loadingText}
                        </Text>
                    ) : null}

                    {error ? (
                        <View style={styles.message}>
                            <Text variant="caption" color="danger">
                                {errorText}
                            </Text>
                            {onRetry ? (
                                <Text variant="link" onPress={onRetry}>
                                    {retryLabel}
                                </Text>
                            ) : null}
                        </View>
                    ) : null}

                    {!loading && !error && options.length === 0 ? (
                        <Text
                            variant="caption"
                            color="notselected"
                            style={styles.message}
                        >
                            {emptyText}
                        </Text>
                    ) : null}

                    {!loading && !error
                        ? options.map((option) => (
                              <Pressable
                                  key={option.id}
                                  accessibilityRole="button"
                                  accessibilityLabel={option.label}
                                  onPress={() => {
                                      onSelect?.(option);
                                      setOpen(false);
                                  }}
                                  style={({ pressed }) => [
                                      styles.option,
                                      (pressed ||
                                          option.id === selectedId) &&
                                          styles.optionSelected,
                                  ]}
                              >
                                  <Text>{option.label}</Text>
                                  {option.id === selectedId ? (
                                      <Icon
                                          name="check"
                                          size={
                                              theme.typography.fontSize.base
                                          }
                                          color={theme.colors.primary}
                                      />
                                  ) : null}
                              </Pressable>
                          ))
                        : null}
                </View>
            ) : null}
        </View>
    );
}
