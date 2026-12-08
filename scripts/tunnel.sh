#!/usr/bin/env bash
# Compila la app móvil (Expo → web) y la publica por un túnel efímero de
# Cloudflare (quick tunnel). Levanta además postgres y API, porque la imagen
# móvil hace de proxy hacia http://api:8000/api/.
#
# La URL pública (https://<algo>.trycloudflare.com) cambia cada vez que arrancas
# y es válida mientras el script siga corriendo. Ctrl+C detiene la app y el túnel.
#
# Uso: ./scripts/tunnel.sh
#      ./scripts/tunnel.sh --no-build   -> reutiliza la imagen móvil ya construida
source "$(dirname "${BASH_SOURCE[0]}")/_common.sh"
ensure_env

build_args=(--build)
if [ "${1:-}" = "--no-build" ]; then
  build_args=()
fi

cleanup() {
  echo
  echo "→ Deteniendo el túnel y la app móvil..."
  "${COMPOSE[@]}" stop tunnel mobile >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

echo "→ Levantando postgres, api y app móvil (build)..."
"${COMPOSE[@]}" up -d "${build_args[@]}" postgres api mobile

echo "→ Iniciando el túnel de Cloudflare..."
"${COMPOSE[@]}" up -d tunnel

echo "→ Esperando la URL pública del túnel..."
url=""
for _ in $(seq 1 30); do
  logs="$("${COMPOSE[@]}" logs --no-color tunnel 2>/dev/null || true)"
  url="$(printf '%s\n' "$logs" | grep -Eo 'https://[a-zA-Z0-9-]+\.trycloudflare\.com' | tail -n 1 || true)"
  [ -n "$url" ] && break
  # Cloudflare limita los quick tunnels anónimos (HTTP 429): no esperes en vano.
  if printf '%s\n' "$logs" | grep -q 'status 429'; then
    break
  fi
  sleep 2
done

echo
if [ -n "$url" ]; then
  echo "App móvil publicada en: ${url}"
  echo "(La URL es temporal: cambia cada vez que reinicias el túnel.)"
elif "${COMPOSE[@]}" logs --no-color tunnel 2>/dev/null | grep -q 'status 429'; then
  echo "Cloudflare rechazó el quick tunnel (429: demasiadas solicitudes)."
  echo "Es un límite temporal de Cloudflare, no del proyecto. Reintenta en unos minutos"
  echo "con: ./scripts/tunnel.sh --no-build"
else
  echo "No se pudo leer la URL todavía. Revisa los logs con: ./scripts/logs.sh tunnel"
fi
echo
echo "La app usa rutas relativas (/api/v1): el backend se sirve por el mismo host."
echo "Sigue los logs con: ./scripts/logs.sh     |     Detén todo con Ctrl+C."

# Mantén el script vivo para que el túnel siga activo y el trap pueda limpiar.
"${COMPOSE[@]}" logs -f tunnel
