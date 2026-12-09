/**
 * Documento: ilustraciones del organismo CropCard.
 * Mapa local tipo de cultivo -> ilustración SVG, sin backend. Los únicos
 * tipos del catálogo son café (`coffee`), maíz (`maize`) y frijol (`bean`);
 * cualquier otro código cae en una ilustración genérica de respaldo.
 */
import { Ellipse, G, Path, Svg } from 'react-native-svg';
import { useTheme } from '../../theme/useTheme';

const VIEW_BOX = '0 0 64 64';

/** Grano de café con su hendidura central. */
function coffeeBean(color) {
    return (
        <G
            fill="none"
            stroke={color}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            transform="rotate(28 32 32)"
        >
            <Ellipse cx={32} cy={32} rx={16} ry={23} />
            <Path d="M32 10 C23 22 41 42 32 54" />
        </G>
    );
}

/** Mazorca de maíz con sus hojas. */
function maizeCob(color) {
    return (
        <G
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path
                d="M20 40 C10 44 8 52 12 58 C19 55 22 48 20 40 Z"
                fill={color}
                stroke="none"
                opacity={0.7}
            />
            <Path
                d="M44 40 C54 44 56 52 52 58 C45 55 42 48 44 40 Z"
                fill={color}
                stroke="none"
                opacity={0.7}
            />
            <Path d="M32 7 C23 7 20 20 20 33 C20 46 25 56 32 56 C39 56 44 46 44 33 C44 20 41 7 32 7 Z" />
            <Path d="M21 21 C28 25 36 25 43 21" />
            <Path d="M20 32 C28 36 36 36 44 32" />
            <Path d="M21 43 C28 47 36 47 43 43" />
            <Path d="M32 8 L32 55" />
        </G>
    );
}

/** Vaina de frijol con sus granos insinuados. */
function beanPod(color) {
    return (
        <G
            fill="none"
            stroke={color}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M14 43 C16 27 29 14 45 14 C53 14 55 21 50 30 C42 43 28 53 18 52 C12 51 12 47 14 43 Z" />
            <Path d="M29 22 C33 27 34 33 31 39" />
            <Path d="M39 17 C43 22 44 28 41 34" />
        </G>
    );
}

/** Respaldo para tipos desconocidos: hoja genérica. */
function genericLeaf(color) {
    return (
        <G
            fill="none"
            stroke={color}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M15 49 C15 28 31 13 52 13 C52 34 36 49 15 49 Z" />
            <Path d="M20 44 C30 34 40 25 50 15" />
        </G>
    );
}

/** Mapa local de los tipos del catálogo a su ilustración. */
export const CROP_ARTWORK = {
    coffee: coffeeBean,
    maize: maizeCob,
    bean: beanPod,
};

/** Ilustración por defecto para tipos no catalogados. */
export const CROP_ARTWORK_FALLBACK = genericLeaf;

/**
 * Devuelve el renderizador de la ilustración del tipo o el respaldo si no se
 * reconoce.
 *
 * @param {string} [typeCode] Código del tipo (`coffee`, `maize`, `bean`).
 * @returns {(color: string) => import('react').ReactElement} Ilustración.
 */
export function getCropArtwork(typeCode) {
    return CROP_ARTWORK[typeCode] ?? CROP_ARTWORK_FALLBACK;
}

/**
 * @param {string} [typeCode] Código del tipo de cultivo.
 * @param {number} size Tamaño en px.
 * @param {string} [color] Color de trazo; por defecto el texto sobre primario.
 */
export function CropTypeArtwork({ typeCode, size, color, style }) {
    const theme = useTheme();
    const resolvedColor = color ?? theme.colors.textOnPrimary;

    return (
        <Svg width={size} height={size} viewBox={VIEW_BOX} style={style}>
            {getCropArtwork(typeCode)(resolvedColor)}
        </Svg>
    );
}
