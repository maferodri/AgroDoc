#!/usr/bin/env bash
# Levanta únicamente el backend: base de datos, API y web (sin la app móvil ni el túnel).
# Si los servicios ya existen, no los recrea salvo que pases --build.
# Tras levantar, aplica las migraciones y el seed de demostración del agrónomo
# (bandeja, detalle e historial con casos reales) salvo que pases --no-seed.
#
# Uso: ./scripts/backend.sh              -> levanta postgres + api + web y siembra datos demo
#      ./scripts/backend.sh --build      -> reconstruye las imágenes primero
#      ./scripts/backend.sh --no-seed    -> no aplica migraciones ni seed
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"

# Carga POSTGRES_USER/POSTGRES_DB de .env para el psql del seed.
set -a
# shellcheck disable=SC1091
[ -f .env ] && . ./.env
set +a

SEED=1
ARGS=()
for arg in "$@"; do
  case "$arg" in
    --no-seed) SEED=0 ;;
    *) ARGS+=("$arg") ;;
  esac
done

"${COMPOSE[@]}" up -d postgres api web "${ARGS[@]}"

# Espera a que la API esté lista para correr Alembic (la BD tarda unos segundos).
if [ "$SEED" -eq 1 ]; then
  echo
  echo "→ Esperando a la API para aplicar migraciones y seed…"
  for _ in $(seq 1 30); do
    if "${COMPOSE[@]}" exec -T api true >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done

  "${COMPOSE[@]}" exec -T api alembic upgrade head

  # Seed idempotente: crea usuarios demo, cultivos, diagnósticos, consultas en
  # todos los estados y mensajes. Se puede reejecutar sin duplicar.
  "${COMPOSE[@]}" exec -T postgres \
    psql -U "${POSTGRES_USER:-agrodoc}" -d "${POSTGRES_DB:-agrodoc_db}" -v ON_ERROR_STOP=1 \
    < scripts/seed_agronomo.sql

  echo
  echo "Usuarios demo (contraseña: Demo1234):"
  echo "  Agrónomo ..... agronomo@demo.com   (perfil + bandeja/historial con casos)"
  echo "  Agricultor ... agricultor@demo.com"
  echo "  Admin ........ admin@demo.com"
fi

echo
echo "Backend levantado:"
echo "  Web ............ http://localhost:${WEB_PORT}"
echo "  API ............ http://localhost:${API_PORT}"
echo "  Swagger ........ http://localhost:${API_PORT}/docs"
echo "  Módulos ........ http://localhost:${API_PORT}/api/v1/<modulo>/health"
echo
echo "Comprobar estado: ./scripts/status.sh"
