#!/usr/bin/env bash
set -euo pipefail

# Crear/actualizar tarjetas.pruebapublica.com en Cloudflare y esperar propagación.
#
# Cómo obtener CF_API_TOKEN:
#   1. Cloudflare Dashboard → My Profile → API Tokens → Create Token.
#   2. Usa la plantilla "Edit zone DNS" o crea uno con:
#      Permissions: Zone → DNS → Edit; Zone → Zone → Read.
#      Zone Resources: Include → Specific zone → pruebapublica.com.
#   3. Copia el token. No lo pegues en el historial ni en Git.
#
# Zone ID:
#   Cloudflare Dashboard → pruebapublica.com → Overview → Zone ID (barra derecha).
#   Si no se indica, el script lo busca con la API.
#
# Uso:
#   export CF_API_TOKEN='...'          # o el script lo pedirá en modo oculto
#   export CF_ZONE_ID='...'            # opcional
#   bash deploy/setup-dns.sh           # DNS only (para emitir el primer cert)
#   PROXIED=true bash deploy/setup-dns.sh  # naranja (después del cert)
#
# Variables opcionales: DOMAIN, SUBDOMAIN, TARGET_IP, TTL.

DOMAIN="${DOMAIN:-pruebapublica.com}"
SUBDOMAIN="${SUBDOMAIN:-tarjetas}"
TARGET_IP="${TARGET_IP:-}"
TTL="${TTL:-120}"
PROXIED="${PROXIED:-false}"
RECORD_NAME="${SUBDOMAIN}.${DOMAIN}"
API="https://api.cloudflare.com/client/v4"

log()  { printf '\n==> %s\n' "$*"; }
fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

for cmd in curl jq; do
  command -v "$cmd" >/dev/null 2>&1 || fail "Falta '$cmd'. Instálalo antes de continuar."
done
command -v dig >/dev/null 2>&1 || command -v nslookup >/dev/null 2>&1 || fail "Falta dig o nslookup para verificar la propagación."

if [ -z "${TARGET_IP:-}" ]; then
  fail "Define TARGET_IP con la IP pública del servidor"
fi

if [ -z "${CF_API_TOKEN:-}" ]; then
  read -r -s -p "CF_API_TOKEN: " CF_API_TOKEN
  printf '\n'
fi
[ -n "${CF_API_TOKEN:-}" ] || fail "CF_API_TOKEN vacío"

AUTH=(-H "Authorization: Bearer ${CF_API_TOKEN}" -H "Content-Type: application/json")

if [ -z "${CF_ZONE_ID:-}" ]; then
  log "Buscando Zone ID de ${DOMAIN}"
  ZONE_RESPONSE="$(curl -fsS "${AUTH[@]}" "${API}/zones?name=${DOMAIN}")" || fail "No se pudo consultar la zona"
  CF_ZONE_ID="$(printf '%s' "$ZONE_RESPONSE" | jq -r '.result[0].id // empty')"
  [ -n "$CF_ZONE_ID" ] || fail "No se encontró ${DOMAIN}. Revisa el token y sus permisos."
fi

log "Zona: ${CF_ZONE_ID} · registro: ${RECORD_NAME} → ${TARGET_IP} (proxied=${PROXIED}, TTL ${TTL})"
EXISTING="$(curl -fsS "${AUTH[@]}" "${API}/zones/${CF_ZONE_ID}/dns_records?type=A&name=${RECORD_NAME}")" || fail "No se pudo listar el registro"
EXISTING_ID="$(printf '%s' "$EXISTING" | jq -r '.result[0].id // empty')"

PAYLOAD="$(jq -n \
  --arg name "$SUBDOMAIN" \
  --arg content "$TARGET_IP" \
  --argjson ttl "$TTL" \
  --argjson proxied "$PROXIED" \
  '{type:"A", name:$name, content:$content, proxied:$proxied, ttl:$ttl}')"

if [ -n "$EXISTING_ID" ]; then
  log "El registro ya existe; actualizando"
  RESULT="$(curl -fsS -X PATCH "${AUTH[@]}" --data "$PAYLOAD" \
    "${API}/zones/${CF_ZONE_ID}/dns_records/${EXISTING_ID}")" || fail "Cloudflare rechazó la actualización"
else
  log "Creando registro A"
  RESULT="$(curl -fsS -X POST "${AUTH[@]}" --data "$PAYLOAD" \
    "${API}/zones/${CF_ZONE_ID}/dns_records")" || fail "Cloudflare rechazó la creación"
fi

printf '%s' "$RESULT" | jq -e '.success == true' >/dev/null || {
  printf '%s\n' "$RESULT" | jq . >&2 || true
  fail "Cloudflare devolvió success=false"
}

log "Registro creado/actualizado. Esperando propagación (máx. 60 s)"
resolve_a() {
  if command -v dig >/dev/null 2>&1; then
    answers="$(dig +short @1.1.1.1 "$RECORD_NAME" A 2>/dev/null || true)"
    [ -n "$answers" ] || answers="$(dig +short "$RECORD_NAME" A 2>/dev/null || true)"
    printf '%s\n' "$answers"
  else
    nslookup "$RECORD_NAME" 1.1.1.1 2>/dev/null | awk '/^Address: /{print $2}' || true
  fi
}

for attempt in $(seq 1 12); do
  ANSWERS="$(resolve_a)"
  if printf '%s\n' "$ANSWERS" | grep -Fxq "$TARGET_IP"; then
    log "OK: ${RECORD_NAME} resuelve a ${TARGET_IP}"
    exit 0
  fi
  printf '    intento %d/12 · respuestas: %s\n' "$attempt" "${ANSWERS//$'\n'/, }"
  sleep 5
done

fail "El registro se creó, pero ${RECORD_NAME} no propagó a ${TARGET_IP} en 60 s. Revisa Cloudflare/DNS."
