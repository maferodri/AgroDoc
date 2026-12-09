/**
 * Documento: Playground de componentes (solo desarrollo).
 * Catálogo por niveles (átomos, moléculas, organismos y feedback) para
 * revisar los componentes de @agrodoc/ui y los exclusivos de la web.
 * Los componentes exclusivos del móvil no se cargan aquí.
 */
import { useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import {
    AGRODOC_LOGO,
    Alert,
    Avatar,
    Badge,
    Button,
    Callout,
    Checkbox,
    CheckboxInput,
    CodeInput,
    ConfidenceBar,
    ConfidenceScore,
    ConfirmDialog,
    CropCard,
    DigitInput,
    Divider,
    DynamicBar,
    FormField,
    GreetingTitle,
    Icon,
    ICON_NAMES,
    Input,
    ListNavButton,
    ListNavigator,
    LoginForm,
    NavItem,
    OptionsButton,
    OrDivider,
    PasswordChecklist,
    PasswordInput,
    PasswordResetConfirmForm,
    PasswordResetForm,
    PestName,
    RegisterForm,
    SelectField,
    StepIndicator,
    Text,
    useTheme,
} from '@agrodoc/ui';
import { SidebarNav } from '../components/SidebarNav';
import { TopBar } from '../components/TopBar';
import { UsersList } from '../components/UsersList';
import { UserActionsMenu } from '../components/UserActionsMenu';
import { ChangeRoleDialog } from '../components/ChangeRoleDialog';
import { AgronomistProfile } from '../components/AgronomistProfile';
import { ConsultationInbox } from '../components/ConsultationInbox';
import { ConsultationDetail } from '../components/ConsultationDetail';
import { ConsultationsHistory } from '../components/ConsultationsHistory';
import { FarmerConsultation } from '../components/FarmerConsultation';
import { CropLocationMap } from '../components/CropLocationMap';
import { CropSavedDialog } from '../components/CropSavedDialog';

/** Cabecera grande que separa cada nivel de composición. */
const LevelSection = ({ title, description, children }) => {
    const theme = useTheme();
    const titleSize = theme.typography.fontSize.xxxl;

    return (
        <View style={{ marginBottom: theme.spacing.xxl }}>
            <View
                style={{
                    backgroundColor: theme.colors.primary,
                    borderRadius: theme.radius.card,
                    paddingVertical: theme.spacing.md,
                    paddingHorizontal: theme.spacing.md,
                    marginBottom: theme.spacing.lg,
                }}
            >
                <Text
                    variant="title"
                    color="textOnPrimary"
                    style={{
                        fontSize: titleSize,
                        lineHeight: Math.round(
                            titleSize * theme.typography.lineHeight.tight
                        ),
                    }}
                >
                    {title}
                </Text>
                <Text variant="caption" color="textOnPrimary">
                    {description}
                </Text>
            </View>

            <View style={{ gap: theme.spacing.lg }}>
                {children}
            </View>
        </View>
    );
};

/** Bloque de un componente concreto dentro de su nivel. */
const CatalogItem = ({ name, children }) => {
    const theme = useTheme();

    return (
        <View style={{ gap: theme.spacing.sm }}>
            <Text variant="subtitle">{name}</Text>
            <View style={{ gap: theme.spacing.sm }}>
                {children}
            </View>
        </View>
    );
};

/** Etiqueta auxiliar para separar ejemplos dentro de un componente. */
const SubTitle = ({ children }) => (
    <Text variant="label" color="notselected">
        {children}
    </Text>
);

/** Mensaje para niveles que todavía no tienen componentes. */
const ComingSoon = ({ children }) => {
    const theme = useTheme();

    return (
        <View
            style={{
                padding: theme.spacing.md,
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.background,
            }}
        >
            <Text variant="body" color="notselected">
                Próximamente: {children}
            </Text>
        </View>
    );
};

/** Ejemplo de uso del logotipo exportado desde `@agrodoc/ui`. */
const LogoDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Tamaños</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.lg,
                }}
            >
                {[48, 72, 120].map((size) => (
                    <View
                        key={size}
                        style={{
                            alignItems: 'center',
                            gap: theme.spacing.xs,
                        }}
                    >
                        <Image
                            source={AGRODOC_LOGO}
                            style={{ width: size, height: size }}
                            resizeMode="contain"
                            accessibilityLabel="Logotipo de AgroDoc"
                        />
                        <Text variant="caption" color="notselected">
                            {size} px
                        </Text>
                    </View>
                ))}
            </View>
        </>
    );
};

const IconGallery = () => {
    const theme = useTheme();

    return (
        <View
            style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: theme.spacing.sm,
            }}
        >
            {ICON_NAMES.map((name) => (
                <View
                    key={name}
                    style={{
                        width: 76,
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                    }}
                >
                    <Icon name={name} color={theme.colors.primary} />
                    <Text variant="caption" color="notselected" align="center">
                        {name}
                    </Text>
                </View>
            ))}
        </View>
    );
};

/**
 * Ejemplo del átomo ListNavButton en sus variantes y estados.
 */
const ListNavButtonDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Anterior y siguiente</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                }}
            >
                <ListNavButton
                    variant="previous"
                    label="Anterior"
                    disabled
                    onPress={() => alert('Página anterior')}
                />
                <ListNavButton
                    variant="next"
                    label="Siguiente"
                    onPress={() => alert('Página siguiente')}
                />
            </View>

            <SubTitle>Números de página</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                }}
            >
                {[1, 2, 3].map((number) => (
                    <ListNavButton
                        key={number}
                        label={String(number)}
                        active={number === 1}
                        onPress={() => alert(`Página ${number}`)}
                    />
                ))}
            </View>
        </>
    );
};

/**
 * Ejemplo del átomo OptionsButton habilitado y deshabilitado.
 */
const OptionsButtonDemo = () => {
    const theme = useTheme();

    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.md,
            }}
        >
            <OptionsButton onPress={() => alert('Más opciones')} />
            <OptionsButton disabled />
        </View>
    );
};

const TabBarDemo = () => {
    const theme = useTheme();
    const [selected, setSelected] = useState('home');

    const tabs = [
        { name: 'home', label: 'Inicio' },
        { name: 'leaf', label: 'Cultivos' },
        { name: 'bell', label: 'Alertas' },
        { name: 'settings', label: 'Ajustes' },
    ];

    return (
        <View
            style={{
                flexDirection: 'row',
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.background,
            }}
        >
            {tabs.map((tab) => {
                const active = selected === tab.name;

                return (
                    <Pressable
                        key={tab.name}
                        onPress={() => setSelected(tab.name)}
                        style={{
                            flex: 1,
                            alignItems: 'center',
                            gap: theme.spacing.xs,
                        }}
                    >
                        <Icon name={tab.name} active={active} />
                        <Text
                            variant="caption"
                            color={active ? 'primary' : 'notselected'}
                            style={
                                active && {
                                    fontWeight: theme.typography.button.fontWeight,
                                }
                            }
                        >
                            {tab.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
};

const NavItemDemo = () => {
    const theme = useTheme();

    const states = [
        { label: 'Deseleccionado', props: {} },
        { label: 'Seleccionado', props: { selected: true } },
        { label: 'Deshabilitado', props: { disabled: true } },
    ];

    return (
        <>
            <SubTitle>Web</SubTitle>
            <View
                style={{
                    gap: theme.spacing.xs,
                    padding: theme.spacing.sm,
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                }}
            >
                {states.map((state) => (
                    <NavItem
                        key={state.label}
                        icon="home"
                        label={state.label}
                        {...state.props}
                    />
                ))}
            </View>

            <SubTitle>Móvil</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    justifyContent: 'space-around',
                    padding: theme.spacing.sm,
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                }}
            >
                {states.map((state) => (
                    <NavItem
                        key={state.label}
                        variant="mobile"
                        icon="home"
                        label={state.label}
                        {...state.props}
                    />
                ))}
            </View>
        </>
    );
};

/**
 * Ejemplo interactivo de la molécula ListNavigator.
 */
const ListNavigatorDemo = () => {
    const theme = useTheme();
    const [page, setPage] = useState(2);

    return (
        <View style={{ gap: theme.spacing.sm, maxWidth: 520 }}>
            <ListNavigator page={page} totalPages={5} onChange={setPage} />
            <Text variant="caption" color="notselected">
                Página {page} de 5
            </Text>
        </View>
    );
};

const GreetingTitleDemo = () => (
    <GreetingTitle greeting="Buenos Días" name="Carlos Estévez" />
);

const CropCardDemo = () => {
    const theme = useTheme();

    return (
        <View style={{ gap: theme.spacing.sm }}>
            <CropCard name="Lote Norte 05" subtitle="Etapa: Floración" typeName="Maíz" typeCode="maize" />
            <CropCard name="Lote El Mirador" subtitle="Estado: Activo" typeName="Café" typeCode="coffee" />
            <CropCard name="Lote La Vega" subtitle="Estado: Activo" typeName="Frijol" typeCode="bean" />
        </View>
    );
};

const SidebarNavDemo = () => {
    const theme = useTheme();
    const [activeKey, setActiveKey] = useState('queries');

    return (
        <View
            style={{
                width: 420,
                height: 720,
                borderWidth: 1,
                borderColor: theme.colors.background,
                borderRadius: theme.radius.card,
                overflow: 'hidden',
            }}
        >
            <SidebarNav
                activeKey={activeKey}
                onSelect={setActiveKey}
                onPremium={() => alert('Suscripción premium')}
                onLogout={() => alert('Cerrar sesión')}
            />
        </View>
    );
};

/** Ejemplo de la barra lateral del portal administrador. */
const SidebarNavAdminDemo = () => {
    const theme = useTheme();
    const [activeKey, setActiveKey] = useState('users');

    return (
        <View
            style={{
                width: 320,
                height: 640,
                borderWidth: 1,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.card,
                overflow: 'hidden',
            }}
        >
            <SidebarNav
                variant="admin"
                activeKey={activeKey}
                disabledKeys={['dashboard', 'subscriptions', 'settings']}
                onSelect={setActiveKey}
                onLogout={() => alert('Cerrar sesión')}
            />
        </View>
    );
};

/** Ejemplo de la barra superior del portal web. */
const TopBarDemo = () => (
    <View style={{ gap: 16 }}>
        <TopBar
            userName="Carlos Estévez"
            onBack={() => alert('Regresar')}
        />
        <TopBar userName="María Agricultora" />
    </View>
);

const AvatarDemo = () => {
    const theme = useTheme();
    const image = '/avatar-demo.svg';

    return (
        <>
            <SubTitle>Tamaños por preset</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.md,
                }}
            >
                {['sm', 'md', 'lg', 'xl'].map((size) => (
                    <Avatar key={size} source={image} size={size} />
                ))}
            </View>

            <SubTitle>Tamaño paramétrico</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.md,
                }}
            >
                <Avatar source={image} size={32} />
                <Avatar source={image} size={64} />
                <Avatar source={image} size={96} />
            </View>

            <SubTitle>Variantes</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.md,
                }}
            >
                <Avatar source={image} size="lg" variant="plain" />
                <Avatar source={image} size="lg" variant="ring" />
            </View>

            <SubTitle>Sin imagen (fallback)</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.md,
                }}
            >
                <Avatar name="Ana Gómez" size="lg" />
                <Avatar size="lg" />
                <Avatar
                    size="lg"
                    fallback={
                        <Icon
                            name="leaf"
                            size={theme.typography.fontSize.xxl}
                            color={theme.colors.primary}
                        />
                    }
                />
            </View>

            <SubTitle>Edición de foto</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.lg,
                }}
            >
                <Avatar
                    source={image}
                    size="xl"
                    badge
                    onBadgePress={() => alert('Cambiar foto')}
                />
                <Avatar source={image} size="lg" variant="ring" badge />
                <Avatar name="Ana Gómez" size="lg" variant="ring" badge />
            </View>
        </>
    );
};

const TextDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Variantes</SubTitle>
            <Text variant="title">Título de sección</Text>
            <Text variant="subtitle">Subtítulo de tarjeta</Text>
            <Text variant="body">
                Texto de cuerpo para descripciones, instrucciones y contenido
                principal de una pantalla.
            </Text>
            <Text variant="caption">Texto auxiliar o metadata</Text>
            <Text variant="label">Etiqueta</Text>

            <SubTitle>Colores semánticos</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.md,
                }}
            >
                <Text color="text">text</Text>
                <Text color="primary">primary</Text>
                <Text color="danger">danger</Text>
                <Text color="success">success</Text>
                <Text color="warning">warning</Text>
            </View>

            <SubTitle>Alineación</SubTitle>
            <View style={{ alignSelf: 'stretch', gap: theme.spacing.xs }}>
                <Text align="left">Izquierda</Text>
                <Text align="center">Centro</Text>
                <Text align="right">Derecha</Text>
            </View>

            <SubTitle>Recorte con numberOfLines</SubTitle>
            <View
                style={{
                    maxWidth: 280,
                    padding: theme.spacing.sm,
                    borderRadius: theme.radius.card,
                    backgroundColor: theme.colors.background,
                }}
            >
                <Text numberOfLines={2}>
                    Monitoreo de humedad del lote norte con alertas automáticas
                    para detectar estrés hídrico durante la temporada de siembra.
                </Text>
            </View>

            <SubTitle>Enlace</SubTitle>
            <Text variant="link" onPress={() => alert('Abrir enlace')}>
                Iniciar Sesión
            </Text>
            <Text variant="body">
                ¿No tienes cuenta?{' '}
                <Text variant="link" onPress={() => alert('Registrarse')}>
                    Regístrate
                </Text>
            </Text>
        </>
    );
};

const CheckboxDemo = () => {
    const theme = useTheme();
    const [checked, setChecked] = useState(true);

    return (
        <>
            <SubTitle>Estados</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: theme.spacing.lg,
                }}
            >
                <View
                    style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                    }}
                >
                    <Checkbox />
                    <Text variant="caption" color="notselected">
                        unchecked
                    </Text>
                </View>
                <View
                    style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                    }}
                >
                    <Checkbox checked />
                    <Text variant="caption" color="notselected">
                        checked
                    </Text>
                </View>
                <View
                    style={{
                        alignItems: 'center',
                        gap: theme.spacing.xs,
                    }}
                >
                    <Checkbox checked disabled />
                    <Text variant="caption" color="notselected">
                        disabled
                    </Text>
                </View>
            </View>

            <SubTitle>Tamaño paramétrico</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.md,
                }}
            >
                {[16, 24, 32, 40].map((size) => (
                    <Checkbox key={size} checked size={size} />
                ))}
            </View>

            <SubTitle>Interactivo</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                }}
            >
                <Checkbox
                    checked={checked}
                    onPress={() => setChecked((current) => !current)}
                />
                <Text variant="body" color="notselected">
                    {checked ? 'Marcado' : 'Sin marcar'}
                </Text>
            </View>
        </>
    );
};

/** Ejemplo del átomo Divider suelto y dentro de una fila. */
const DividerDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Suelto</SubTitle>
            <Divider />

            <SubTitle>Dentro de una fila</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                }}
            >
                <Text variant="caption" color="notselected">
                    Izquierda
                </Text>
                <Divider style={{ flex: 1 }} />
                <Text variant="caption" color="notselected">
                    Derecha
                </Text>
            </View>
        </>
    );
};

/** Ejemplo del átomo DynamicBar como barra de progreso y de cantidad. */
const DynamicBarDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Porcentaje ocupado</SubTitle>
            <View style={{ gap: theme.spacing.sm }}>
                {[0, 25, 50, 75, 100].map((value) => (
                    <View key={value} style={{ gap: theme.spacing.xs }}>
                        <DynamicBar
                            value={value}
                            accessibilityLabel={`Progreso ${value}%`}
                        />
                        <Text variant="caption" color="notselected">
                            {value}%
                        </Text>
                    </View>
                ))}
            </View>

            <SubTitle>Altura</SubTitle>
            <View style={{ gap: theme.spacing.sm }}>
                <DynamicBar value={60} height={4} />
                <DynamicBar value={60} height={8} />
                <DynamicBar value={60} height={16} />
                <DynamicBar value={75} color="secondary" />
            </View>
        </>
    );
};

const FormFieldDemo = () => {
    const [email, setEmail] = useState('');
    const [lotName, setLotName] = useState('');

    return (
        <>
            <SubTitle>Con etiqueta, obligatorio y ayuda</SubTitle>
            <FormField
                label="Correo Electrónico"
                placeholder="nombre@ejemplo.com"
                value={email}
                onChangeText={setEmail}
                helperText="Usaremos este correo para las notificaciones."
                required
            />

            <SubTitle>Con error (mensaje del esquema Zod)</SubTitle>
            <FormField
                label="Nombre del lote"
                placeholder="Ej. Lote Norte 05"
                value={lotName}
                onChangeText={setLotName}
                error="El nombre del lote es obligatorio"
                required
            />

            <SubTitle>Sin etiqueta y deshabilitado</SubTitle>
            <FormField placeholder="Solo placeholder" />
            <FormField label="Variedad" value="Maíz amarillo" disabled />
        </>
    );
};

const SelectFieldDemo = () => {
    const [selected, setSelected] = useState(1);
    const options = [
        { id: 1, label: 'Café' },
        { id: 2, label: 'Frijol' },
        { id: 3, label: 'Maíz' },
    ];

    return (
        <>
            <SubTitle>Con valor elegido</SubTitle>
            <SelectField
                label="Tipo De Cultivo"
                options={options}
                selectedId={selected}
                onSelect={(option) => setSelected(option.id)}
            />

            <SubTitle>Lista vacía</SubTitle>
            <SelectField label="Variedad" options={[]} />
        </>
    );
};

const PasswordInputDemo = () => {
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('secreto123');

    return (
        <>
            <SubTitle>Login</SubTitle>
            <PasswordInput
                label="Contraseña"
                placeholder="Ingresa tu contraseña"
                value={password}
                onChangeText={setPassword}
                required
            />

            <SubTitle>Ayuda y error</SubTitle>
            <PasswordInput
                label="Nueva contraseña"
                placeholder="Mínimo 8 caracteres"
                helperText="Usa al menos 8 caracteres."
                required
            />
            <PasswordInput
                label="Confirmación"
                placeholder="Repite la contraseña"
                value={confirmation}
                onChangeText={setConfirmation}
                error="Las contraseñas no coinciden"
                required
            />
        </>
    );
};

const PasswordChecklistDemo = () => {
    const [password, setPassword] = useState('Agro');

    return (
        <>
            <SubTitle>En vivo</SubTitle>
            <PasswordInput
                label="Contraseña"
                placeholder="Escribe una contraseña"
                value={password}
                onChangeText={setPassword}
            />
            <PasswordChecklist password={password} />
        </>
    );
};

const CheckboxInputDemo = () => {
    const [accepted, setAccepted] = useState(false);

    return (
        <>
            <SubTitle>Interactivo</SubTitle>
            <CheckboxInput
                checked={accepted}
                onChange={setAccepted}
                label="Acepto que mis fotos se usen para mejorar el modelo (opcional)"
            />

            <SubTitle>Deshabilitado</SubTitle>
            <CheckboxInput
                checked
                disabled
                label="Esta opción está bloqueada"
            />
        </>
    );
};

/** Ejemplo de la molécula OrDivider para separar métodos de acceso. */
const OrDividerDemo = () => (
    <>
        <SubTitle>Etiqueta por defecto</SubTitle>
        <OrDivider />

        <SubTitle>Etiqueta personalizada</SubTitle>
        <OrDivider label="o continúa con" />
    </>
);

/** Ejemplo de la molécula StepIndicator con barras al 0% o al 100%. */
const StepIndicatorDemo = () => {
    const theme = useTheme();
    const [completed, setCompleted] = useState(2);

    return (
        <>
            <SubTitle>Pasos completados</SubTitle>
            <View style={{ gap: theme.spacing.md }}>
                {[0, 2, 5].map((step) => (
                    <View key={step} style={{ gap: theme.spacing.xs }}>
                        <Text variant="caption" color="notselected">
                            {step} de 5
                        </Text>
                        <StepIndicator steps={5} completed={step} />
                    </View>
                ))}
            </View>

            <SubTitle>Interactivo</SubTitle>
            <View style={{ gap: theme.spacing.sm }}>
                <StepIndicator steps={4} completed={completed} />
                <Button
                    title={completed >= 4 ? 'Reiniciar' : 'Avanzar paso'}
                    variant="secondary"
                    onPress={() =>
                        setCompleted((current) =>
                            current >= 4 ? 0 : current + 1
                        )
                    }
                />
            </View>
        </>
    );
};

/** Ejemplo interactivo del organismo LoginForm en sus dos variantes. */
const LoginFormPreview = ({ variant }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    // Simula el envío para revisar el estado de carga del botón principal.
    const handleSubmit = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            alert(
                `Iniciar sesión · ${email || 'sin correo'} · ${
                    password ? 'contraseña capturada' : 'sin contraseña'
                }`
            );
        }, 600);
    };

    return (
        <LoginForm
            variant={variant}
            email={email}
            password={password}
            onChangeEmail={setEmail}
            onChangePassword={setPassword}
            onSubmit={handleSubmit}
            onForgotPassword={() => alert('Recuperar contraseña')}
            onRegister={() => alert('Crear cuenta')}
            loading={loading}
        />
    );
};

/** Ejemplo interactivo del organismo RegisterForm en sus dos variantes. */
const RegisterFormPreview = ({ variant }) => {
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [consent, setConsent] = useState(false);
    const [loading, setLoading] = useState(false);

    // Simula el envío para revisar el estado de carga del botón principal.
    const handleSubmit = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            alert(
                `Crear cuenta · ${fullName || 'sin nombre'} · ${
                    email || 'sin correo'
                } · ${consent ? 'con' : 'sin'} consentimiento`
            );
        }, 600);
    };

    return (
        <RegisterForm
            variant={variant}
            fullName={fullName}
            email={email}
            password={password}
            confirmPassword={confirmPassword}
            consentAccepted={consent}
            onChangeFullName={setFullName}
            onChangeEmail={setEmail}
            onChangePassword={setPassword}
            onChangeConfirmPassword={setConfirmPassword}
            onChangeConsent={setConsent}
            onSubmit={handleSubmit}
            onLogin={() => alert('Iniciar sesión')}
            loading={loading}
        />
    );
};

const RegisterFormDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Web (tarjeta sobre fondo del catálogo)</SubTitle>
            {/* El fondo gris permite ver la tarjeta sin simular una página blanca. */}
            <View
                style={{
                    backgroundColor: theme.colors.background,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 620 }}>
                    <RegisterFormPreview variant="web" />
                </View>
            </View>

            <SubTitle>Móvil (sin tarjeta)</SubTitle>
            <View
                style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 380 }}>
                    <RegisterFormPreview variant="mobile" />
                </View>
            </View>
        </>
    );
};

const LoginFormDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Web (tarjeta sobre fondo del catálogo)</SubTitle>
            {/* El fondo gris permite ver la tarjeta sin simular una página blanca. */}
            <View
                style={{
                    backgroundColor: theme.colors.background,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 420 }}>
                    <LoginFormPreview variant="web" />
                </View>
            </View>

            <SubTitle>Móvil (sin tarjeta)</SubTitle>
            <View
                style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 380 }}>
                    <LoginFormPreview variant="mobile" />
                </View>
            </View>
        </>
    );
};

/** Ejemplo interactivo del organismo PasswordResetForm en sus dos variantes. */
const PasswordResetFormPreview = ({ variant }) => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    // Simula el envío del código para revisar el estado de carga del botón.
    const handleSubmit = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            alert(`Enviar código · ${email || 'sin correo'}`);
        }, 600);
    };

    return (
        <PasswordResetForm
            variant={variant}
            email={email}
            onChangeEmail={setEmail}
            onSubmit={handleSubmit}
            onLogin={() => alert('Iniciar sesión')}
            loading={loading}
        />
    );
};

const PasswordResetFormDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Web (tarjeta sobre fondo del catálogo)</SubTitle>
            {/* El fondo gris permite ver la tarjeta sin simular una página blanca. */}
            <View
                style={{
                    backgroundColor: theme.colors.background,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 480 }}>
                    <PasswordResetFormPreview variant="web" />
                </View>
            </View>

            <SubTitle>Móvil (sin tarjeta)</SubTitle>
            <View
                style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 380 }}>
                    <PasswordResetFormPreview variant="mobile" />
                </View>
            </View>
        </>
    );
};

/** Ejemplo interactivo del organismo PasswordResetConfirmForm. */
const PasswordResetConfirmFormPreview = ({ variant }) => {
    const [code, setCode] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    // Simula el envío para revisar el estado de carga del botón principal.
    const handleSubmit = () => {
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            alert(`Restablecer · ${code || 'sin código'}`);
        }, 600);
    };

    return (
        <PasswordResetConfirmForm
            variant={variant}
            code={code}
            onChangeCode={setCode}
            newPassword={newPassword}
            confirmPassword={confirmPassword}
            onChangeNewPassword={setNewPassword}
            onChangeConfirmPassword={setConfirmPassword}
            onSubmit={handleSubmit}
            onCancel={() => alert('Cancelar')}
            onResend={() => alert('Reenviar código')}
            loading={loading}
            email="usuario@agro.com"
        />
    );
};

const PasswordResetConfirmFormDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Web (tarjeta sobre fondo del catálogo)</SubTitle>
            {/* El fondo gris permite ver la tarjeta sin simular una página blanca. */}
            <View
                style={{
                    backgroundColor: theme.colors.background,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 480 }}>
                    <PasswordResetConfirmFormPreview variant="web" />
                </View>
            </View>

            <SubTitle>Móvil (sin tarjeta)</SubTitle>
            <View
                style={{
                    backgroundColor: theme.colors.surface,
                    borderRadius: theme.radius.card,
                    padding: theme.spacing.lg,
                    alignItems: 'center',
                }}
            >
                <View style={{ width: '100%', maxWidth: 380 }}>
                    <PasswordResetConfirmFormPreview variant="mobile" />
                </View>
            </View>
        </>
    );
};

/** Datos de ejemplo para el organismo UsersList. */
const DEMO_USERS_BASE = [
    {
        full_name: 'Carlos Estévez',
        email: 'carlos.e@agricola.com',
        role: 'farmer',
        is_active: true,
        created_at: '2023-10-12T00:00:00.000Z',
    },
    {
        full_name: 'María Rodríguez',
        email: 'maria.r@agrodoc.com',
        role: 'agronomist',
        is_active: true,
        created_at: '2023-11-05T00:00:00.000Z',
    },
    {
        full_name: 'Juan López',
        email: 'j.lopez@fincanorte.com',
        role: 'farmer',
        is_active: false,
        created_at: '2023-08-22T00:00:00.000Z',
    },
    {
        full_name: 'Ana Administradora',
        email: 'ana.admin@agrodoc.com',
        role: 'admin',
        is_active: true,
        created_at: '2023-09-01T00:00:00.000Z',
    },
];

/** Genera 45 usuarios para mostrar la paginación completa del diseño. */
const DEMO_USERS = Array.from({ length: 45 }, (_, index) => {
    const base = DEMO_USERS_BASE[index % DEMO_USERS_BASE.length];

    return {
        ...base,
        id: `demo-user-${index}`,
        full_name:
            index < DEMO_USERS_BASE.length
                ? base.full_name
                : `${base.full_name} ${index}`,
        email:
            index < DEMO_USERS_BASE.length
                ? base.email
                : base.email.replace('@', `${index}@`),
    };
});

/** Ejemplo interactivo del organismo UsersList. */
const UsersListDemo = () => {
    const [page, setPage] = useState(1);

    return (
        <UsersList
            users={DEMO_USERS}
            page={page}
            pageSize={3}
            onPageChange={setPage}
            onOptionsPress={(user) => alert(`Opciones de ${user.full_name}`)}
        />
    );
};

/** Datos de ejemplo para los organismos de consultas del agrónomo. */
const DEMO_CONSULTATIONS = [
    {
        id: 'c1111111-1111-4111-8111-111111111111',
        requester_id: '22222222-2222-4222-8222-222222222222',
        agronomist_id: '33333333-3333-4333-8333-333333333333',
        status: 'assigned',
        image_url:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        model_label: 'maize_leaf_spot',
        model_confidence: 0.42,
        confidence_percent: 42,
        verified_label: null,
        crop: { crop_type: 'Maíz', lot: 'Lote Norte' },
        created_at: '2026-01-12T09:15:00.000Z',
    },
    {
        id: 'c2222222-2222-4222-8222-222222222222',
        requester_id: '22222222-2222-4222-8222-222222222222',
        agronomist_id: '33333333-3333-4333-8333-333333333333',
        status: 'closed',
        image_url:
            'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        model_label: 'coffee_leaf_rust',
        model_confidence: 0.88,
        confidence_percent: 88,
        verified_label: 'coffee_leaf_rust',
        crop: { crop_type: 'Café', lot: 'Lote Sur' },
        created_at: '2026-01-10T08:00:00.000Z',
    },
];

/** Ejemplo interactivo de la bandeja del agrónomo. */
const ConsultationInboxDemo = () => {
    const [sort, setSort] = useState('oldest');
    const [selectedId, setSelectedId] = useState(null);

    return (
        <View style={{ height: 420 }}>
            <ConsultationInbox
                consultations={DEMO_CONSULTATIONS}
                sort={sort}
                onSortChange={setSort}
                selectedId={selectedId}
                onSelect={setSelectedId}
            />
        </View>
    );
};

/** Ejemplo del detalle de consulta con conversación y respuesta. */
const ConsultationDetailDemo = () => {
    const consultation = DEMO_CONSULTATIONS[0];

    return (
        <View style={{ height: 640 }}>
            <ConsultationDetail
                consultation={consultation}
                crop={{
                    id: 'a1111111-1111-4111-8111-111111111111',
                    name: 'Lote Norte',
                    growth_stage: 'vegetativo',
                    status: 'active',
                    planted_on: '2026-01-01',
                    latitude: 14.07,
                    longitude: -87.19,
                }}
                messages={[
                    {
                        id: 'm1',
                        consultation_id: consultation.id,
                        author_id: '22222222-2222-4222-8222-222222222222',
                        author_role: 'farmer',
                        body: 'Las hojas tienen manchas amarillas, ¿qué puedo aplicar?',
                        created_at: '2026-01-12T09:20:00.000Z',
                    },
                ]}
                pestOptions={[
                    {
                        id: 1,
                        model_label: 'maize_leaf_spot',
                        common_name: 'Mancha foliar del maíz',
                    },
                ]}
                error={undefined}
                onSend={() => {}}
                onVerifiedLabelChange={() => {}}
                onModelCorrectChange={() => {}}
                onResolve={() => {}}
                onBack={() => {}}
            />
        </View>
    );
};

/** Ejemplo del seguimiento de la consulta en el portal del agricultor. */
const FarmerConsultationDemo = () => (
    <View style={{ height: 460 }}>
        <FarmerConsultation
            consultation={{ ...DEMO_CONSULTATIONS[0], status: 'answered' }}
            messages={[
                {
                    id: 'm1',
                    consultation_id: DEMO_CONSULTATIONS[0].id,
                    author_id: '22222222-2222-4222-8222-222222222222',
                    author_role: 'farmer',
                    body: 'Las hojas tienen manchas amarillas, ¿qué puedo aplicar?',
                    created_at: '2026-01-12T09:20:00.000Z',
                },
                {
                    id: 'm2',
                    consultation_id: DEMO_CONSULTATIONS[0].id,
                    author_id: '33333333-3333-4333-8333-333333333333',
                    author_role: 'agronomist',
                    body: 'Aplica fungicida a base de cobre en el follaje cada 8 días.',
                    created_at: '2026-01-12T11:05:00.000Z',
                },
            ]}
            onSend={() => {}}
        />
    </View>
);

/** Ejemplo del historial de consultas resueltas. */
const ConsultationsHistoryDemo = () => (
    <ConsultationsHistory
        consultations={DEMO_CONSULTATIONS.filter((c) => c.status === 'closed')}
    />
);

/** Ejemplo de la tarjeta del perfil del agrónomo. */
const AgronomistProfileDemo = () => (
    <AgronomistProfile
        account={DEMO_USERS_BASE[0]}
        profile={{
            user_id: '33333333-3333-4333-8333-333333333333',
            specialty: 'Fitopatología',
            license_number: 'AGR-1234',
            is_available: true,
        }}
    />
);

/** Ejemplo del menú de acciones anclado a su botón de tres puntos. */
const UserActionsMenuDemo = () => {
    const [visible, setVisible] = useState(false);
    const [anchor, setAnchor] = useState(null);
    const triggerRef = useRef(null);
    const user = DEMO_USERS_BASE[0];

    const openMenu = () => {
        triggerRef.current?.measureInWindow((x, y, width, height) => {
            setAnchor({ x, y, width, height });
            setVisible(true);
        });
    };

    return (
        <View style={{ alignItems: 'flex-start' }}>
            <View ref={triggerRef} collapsable={false}>
                <OptionsButton
                    accessibilityLabel="Opciones de demostración"
                    onPress={openMenu}
                />
            </View>
            <UserActionsMenu
                visible={visible}
                user={user}
                anchor={anchor}
                onClose={() => setVisible(false)}
                onRoleChange={(selected) => {
                    setVisible(false);
                    alert(`Cambiar rol de ${selected.full_name}`);
                }}
                onToggleActive={(selected) => {
                    setVisible(false);
                    alert(`Alternar acceso de ${selected.full_name}`);
                }}
            />
        </View>
    );
};

/** Ejemplo interactivo del diálogo de cambio de rol. */
const ChangeRoleDialogDemo = () => {
    const [visible, setVisible] = useState(false);
    const [user, setUser] = useState(DEMO_USERS_BASE[0]);
    const [role, setRole] = useState(DEMO_USERS_BASE[0].role);

    return (
        <>
            <Button
                title="Cambiar rol"
                variant="outline"
                onPress={() => {
                    setRole(user.role);
                    setVisible(true);
                }}
            />
            <ChangeRoleDialog
                visible={visible}
                user={user}
                selectedRole={role}
                onSelectRole={setRole}
                onConfirm={(nextRole) => {
                    setUser((current) => ({ ...current, role: nextRole }));
                    setVisible(false);
                }}
                onCancel={() => setVisible(false)}
            />
        </>
    );
};

const BadgeDemo = () => {
    const theme = useTheme();

    return (
        <>
            <SubTitle>Variantes base</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                }}
            >
                <Badge variant="healthy">Saludable</Badge>
                <Badge variant="warning">Atención</Badge>
                <Badge variant="danger">Riesgo</Badge>
                <Badge variant="premium">Premium</Badge>
            </View>

            <SubTitle>Roles</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                }}
            >
                <Badge variant="farmer">Agricultor</Badge>
                <Badge variant="agronomist">Agrónomo</Badge>
                <Badge variant="admin">Administrador</Badge>
            </View>

            <SubTitle>Estados con indicador</SubTitle>
            <View
                style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: theme.spacing.sm,
                }}
            >
                <Badge variant="active" dot>
                    ACTIVO
                </Badge>
                <Badge variant="inactive" dot>
                    INACTIVO
                </Badge>
            </View>
        </>
    );
};

const ConfidenceBarDemo = () => {
    const theme = useTheme();

    return (
        <View style={{ gap: theme.spacing.lg, maxWidth: 480 }}>
            <ConfidenceBar value={92.8} />
            <ConfidenceBar value={64.2} />
            <ConfidenceBar value={34.7} />
        </View>
    );
};

const PestNameDemo = () => {
    const theme = useTheme();

    return (
        <View
            style={{
                maxWidth: 480,
                padding: theme.spacing.lg,
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.special,
            }}
        >
            <PestName name="Cafe Roya" />
        </View>
    );
};

const CalloutDemo = () => (
    <View style={{ maxWidth: 480 }}>
        <Callout message="Si no tienes acceso a tu correo, contacta con el administrador de la finca o el panel de soporte técnico." />
    </View>
);

const DigitInputDemo = () => {
    const theme = useTheme();
    const [digits, setDigits] = useState(['', '', '']);

    return (
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, maxWidth: 240 }}>
            {digits.map((digit, index) => (
                <DigitInput
                    key={index}
                    style={{ flex: 1 }}
                    value={digit}
                    onChangeText={(text) =>
                        setDigits((current) =>
                            current.map((value, position) =>
                                position === index ? text : value
                            )
                        )
                    }
                    accessibilityLabel={`Dígito ${index + 1} de ejemplo`}
                />
            ))}
        </View>
    );
};

const ConfidenceScoreDemo = () => {
    const theme = useTheme();

    return (
        <View
            style={{
                maxWidth: 480,
                padding: theme.spacing.lg,
                borderRadius: theme.radius.card,
                backgroundColor: theme.colors.special,
            }}
        >
            <ConfidenceScore value={92.8} />
        </View>
    );
};

const CodeInputDemo = () => {
    const [code, setCode] = useState('');

    return (
        <View style={{ maxWidth: 480 }}>
            <CodeInput
                value={code}
                onChangeText={setCode}
                onResend={() => alert('Reenviar código')}
            />
        </View>
    );
};

const AlertDemo = () => {
    const theme = useTheme();

    return (
        <View style={{ gap: theme.spacing.md, maxWidth: 480 }}>
            <Alert
                variant="info"
                title="Nuevo diagnóstico disponible"
                message="Tu análisis de la foto ya está listo."
            />
            <Alert
                variant="weather"
                title="Lluvia prevista"
                message="Considera posponer el riego."
            />
            <Alert
                variant="critical"
                title="Plaga detectada"
                message="Revisa el lote norte lo antes posible."
            />
        </View>
    );
};

const ConfirmDialogDemo = () => {
    const [visible, setVisible] = useState(false);

    return (
        <>
            <Button
                title="Eliminar cultivo"
                variant="danger"
                onPress={() => setVisible(true)}
            />
            <ConfirmDialog
                visible={visible}
                title="Eliminar cultivo"
                message="Esta acción no se puede deshacer."
                confirmLabel="Eliminar"
                destructive
                onConfirm={() => setVisible(false)}
                onCancel={() => setVisible(false)}
            />
        </>
    );
};

const CropLocationMapDemo = () => {
    const [coordinates, setCoordinates] = useState(null);

    return (
        <CropLocationMap coordinates={coordinates} onChange={setCoordinates} />
    );
};

const CropSavedDialogDemo = () => {
    const [visible, setVisible] = useState(false);

    return (
        <>
            <Button
                title="Ver diálogo de cultivo"
                onPress={() => setVisible(true)}
            />
            <CropSavedDialog
                visible={visible}
                crop={{
                    id: '88888888-8888-4888-8888-888888888888',
                    name: 'Lote Norte 05',
                    planted_on: '2026-01-10',
                }}
                typeName="Maíz Amarillo"
                onOpenCrops={() => setVisible(false)}
                onOpenDetail={() => setVisible(false)}
            />
        </>
    );
};

export default function Playground() {
    const theme = useTheme();

    return (
        <View
            style={{
                minHeight: '100vh',
                alignItems: 'center',
                backgroundColor: theme.colors.surface,
                padding: theme.spacing.screenPadding,
            }}
        >
            <View style={{ width: '100%', maxWidth: 480 }}>
                <Text
                    variant="title"
                    style={{ marginBottom: theme.spacing.xs }}
                >
                    Catálogo de componentes
                </Text>
                <Text
                    variant="body"
                    color="notselected"
                    style={{ marginBottom: theme.spacing.xxl }}
                >
                    Explora los átomos, moléculas y organismos disponibles en
                    @agrodoc/ui.
                </Text>

                <LevelSection
                    title="Átomos"
                    description="Piezas indivisibles: botones, campos, texto, avatares e iconos."
                >
                    <CatalogItem name="Button">
                        <Button title="Primary" onPress={() => alert('ok')} />
                        <Button title="Secondary" variant="secondary" />
                        <Button title="Danger" variant="danger" />
                        <Button title="Ghost" variant="ghost" />
                        <Button title="Outline" variant="outline" />
                        <Button title="Disabled" disabled />
                        <Button title="Loading" loading />
                        <Button title="Full width" fullWidth />
                        <Button
                            title="Agregar"
                            icon={
                                <Icon
                                    name="plus"
                                    size={theme.typography.button.fontSize}
                                    color={theme.colors.textOnPrimary}
                                />
                            }
                        />
                    </CatalogItem>

                    <CatalogItem name="Input">
                        <Input placeholder="nombre@ejemplo.com" />
                        <Input placeholder="nombre@ejemplo.com" symbol="✉" />
                        <Input
                            placeholder="Buscar cultivo"
                            symbol={
                                <Icon
                                    name="leaf"
                                    size={theme.typography.body.fontSize}
                                    color={theme.colors.notselected}
                                />
                            }
                            trailing={
                                <Icon
                                    name="camera"
                                    size={theme.typography.body.fontSize}
                                    color={theme.colors.notselected}
                                />
                            }
                        />
                        <Input placeholder="Con error" status="error" />
                        <Input placeholder="Deshabilitado" disabled />
                    </CatalogItem>

                    <CatalogItem name="DigitInput">
                        <DigitInputDemo />
                    </CatalogItem>

                    <CatalogItem name="Text">
                        <TextDemo />
                    </CatalogItem>
                    <CatalogItem name="Checkbox">
                        <CheckboxDemo />
                    </CatalogItem>

                    <CatalogItem name="Divider">
                        <DividerDemo />
                    </CatalogItem>

                    <CatalogItem name="DynamicBar">
                        <DynamicBarDemo />
                    </CatalogItem>

                    <CatalogItem name="Avatar">
                        <AvatarDemo />
                    </CatalogItem>

                    <CatalogItem name="Logo AgroDoc">
                        <LogoDemo />
                    </CatalogItem>

                    <CatalogItem name="Icon">
                        <SubTitle>Todos los iconos</SubTitle>
                        <IconGallery />

                        <SubTitle>Estados</SubTitle>
                        <View
                            style={{
                                flexDirection: 'row',
                                gap: theme.spacing.lg,
                            }}
                        >
                            <View
                                style={{
                                    alignItems: 'center',
                                    gap: theme.spacing.xs,
                                }}
                            >
                                <Icon name="home" active />
                                <Text variant="caption" color="notselected">
                                    active
                                </Text>
                            </View>
                            <View
                                style={{
                                    alignItems: 'center',
                                    gap: theme.spacing.xs,
                                }}
                            >
                                <Icon name="home" active={false} />
                                <Text variant="caption" color="notselected">
                                    inactive
                                </Text>
                            </View>
                            <View
                                style={{
                                    alignItems: 'center',
                                    gap: theme.spacing.xs,
                                }}
                            >
                                <Icon name="home" color={theme.colors.danger} />
                                <Text variant="caption" color="notselected">
                                    color
                                </Text>
                            </View>
                        </View>

                        <SubTitle>Composición</SubTitle>
                        <Button
                            title="Agregar"
                            icon={
                                <Icon
                                    name="plus"
                                    size={theme.typography.button.fontSize}
                                    color={theme.colors.textOnPrimary}
                                />
                            }
                        />

                        <SubTitle>Barra de tareas</SubTitle>
                        <TabBarDemo />
                    </CatalogItem>

                    <CatalogItem name="Badge">
                        <BadgeDemo />
                    </CatalogItem>

                    <CatalogItem name="ListNavButton">
                        <ListNavButtonDemo />
                    </CatalogItem>

                    <CatalogItem name="OptionsButton">
                        <OptionsButtonDemo />
                    </CatalogItem>
                </LevelSection>

                <LevelSection
                    title="Moléculas"
                    description="Composición de átomos con una función concreta, como los campos de formulario."
                >
                    <CatalogItem name="FormField">
                        <FormFieldDemo />
                    </CatalogItem>

                    <CatalogItem name="SelectField">
                        <SelectFieldDemo />
                    </CatalogItem>

                    <CatalogItem name="CodeInput">
                        <CodeInputDemo />
                    </CatalogItem>

                    <CatalogItem name="PasswordInput">
                        <PasswordInputDemo />
                    </CatalogItem>

                    <CatalogItem name="PasswordChecklist">
                        <PasswordChecklistDemo />
                    </CatalogItem>

                    <CatalogItem name="CheckboxInput">
                        <CheckboxInputDemo />
                    </CatalogItem>

                    <CatalogItem name="OrDivider">
                        <OrDividerDemo />
                    </CatalogItem>

                    <CatalogItem name="StepIndicator">
                        <StepIndicatorDemo />
                    </CatalogItem>

                    <CatalogItem name="ConfidenceBar">
                        <ConfidenceBarDemo />
                    </CatalogItem>

                    <CatalogItem name="PestName">
                        <PestNameDemo />
                    </CatalogItem>

                    <CatalogItem name="ConfidenceScore">
                        <ConfidenceScoreDemo />
                    </CatalogItem>

                    <CatalogItem name="NavItem">
                        <NavItemDemo />
                    </CatalogItem>

                    <CatalogItem name="ListNavigator">
                        <ListNavigatorDemo />
                    </CatalogItem>

                    <CatalogItem name="Callout">
                        <CalloutDemo />
                    </CatalogItem>
                </LevelSection>

                <LevelSection
                    title="Organismos"
                    description="Secciones completas formadas por átomos y moléculas."
                >
                    <CatalogItem name="LoginForm">
                        <LoginFormDemo />
                    </CatalogItem>

                    <CatalogItem name="RegisterForm">
                        <RegisterFormDemo />
                    </CatalogItem>

                    <CatalogItem name="GreetingTitle">
                        <GreetingTitleDemo />
                    </CatalogItem>

                    <CatalogItem name="CropCard">
                        <CropCardDemo />
                    </CatalogItem>

                    <CatalogItem name="CropLocationMap (web)">
                        <CropLocationMapDemo />
                    </CatalogItem>

                    <CatalogItem name="SidebarNav (web)">
                        <SidebarNavDemo />
                    </CatalogItem>

                    <CatalogItem name="SidebarNav admin (web)">
                        <SidebarNavAdminDemo />
                    </CatalogItem>

                    <CatalogItem name="TopBar (web)">
                        <TopBarDemo />
                    </CatalogItem>

                    <CatalogItem name="UsersList (web)">
                        <UsersListDemo />
                    </CatalogItem>

                    <CatalogItem name="UserActionsMenu (web)">
                        <UserActionsMenuDemo />
                    </CatalogItem>

                    <CatalogItem name="ChangeRoleDialog (web)">
                        <ChangeRoleDialogDemo />
                    </CatalogItem>

                    <CatalogItem name="ConsultationInbox (web)">
                        <ConsultationInboxDemo />
                    </CatalogItem>

                    <CatalogItem name="ConsultationDetail (web)">
                        <ConsultationDetailDemo />
                    </CatalogItem>

                    <CatalogItem name="ConsultationsHistory (web)">
                        <ConsultationsHistoryDemo />
                    </CatalogItem>

                    <CatalogItem name="FarmerConsultation (web)">
                        <FarmerConsultationDemo />
                    </CatalogItem>

                    <CatalogItem name="AgronomistProfile (web)">
                        <AgronomistProfileDemo />
                    </CatalogItem>

                    <CatalogItem name="PasswordResetForm">
                        <PasswordResetFormDemo />
                    </CatalogItem>

                    <CatalogItem name="PasswordResetConfirmForm">
                        <PasswordResetConfirmFormDemo />
                    </CatalogItem>

                    <ComingSoon>
                        header compartido. La barra inferior móvil vive en
                        apps/mobile.
                    </ComingSoon>
                </LevelSection>

                <LevelSection
                    title="Feedback"
                    description="Estados de respuesta para el usuario."
                >
                    <CatalogItem name="Alert">
                        <AlertDemo />
                    </CatalogItem>

                    <CatalogItem name="ConfirmDialog">
                        <ConfirmDialogDemo />
                    </CatalogItem>

                    <CatalogItem name="CropSavedDialog (web)">
                        <CropSavedDialogDemo />
                    </CatalogItem>
                </LevelSection>
            </View>
        </View>
    );
}
