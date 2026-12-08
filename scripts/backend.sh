#!/usr/bin/env bash
# Levanta únicamente el backend: base de datos, API y web (sin la app móvil ni el túnel).
# Si los servicios ya existen, no los recrea salvo que pases --build.
# Uso: ./scripts/backend.sh              -> levanta postgres + api + web
#      ./scripts/backend.sh --build      -> reconstruye las imágenes primero
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"
ensure_env

"${COMPOSE[@]}" up -d postgres api web "$@"

echo
echo "Backend levantado:"
echo "  Web ............ http://localhost:${WEB_PORT}"
echo "  API ............ http://localhost:${API_PORT}"
echo "  Swagger ........ http://localhost:${API_PORT}/docs"
echo "  Módulos ........ http://localhost:${API_PORT}/api/v1/<modulo>/health"
echo
echo "Comprobar estado: ./scripts/status.sh"
