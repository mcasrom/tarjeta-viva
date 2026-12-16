#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${DOMAIN:-tarjetas.pruebapublica.com}"
EMAIL="${EMAIL:-info@pruebapublica.com}"
APP_DIR="${APP_DIR:-/opt/tarjeta-viva}"
REPO_URL="${REPO_URL:-}"  # opcional: URL del repo para clonar
COMPOSE="docker compose"

log() { printf '\n==> %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] && SUDO="" || SUDO="sudo"

log "Comprobando Docker y Compose"
if ! command -v docker >/dev/null 2>&1; then
  $SUDO apt-get update
  $SUDO apt-get install -y ca-certificates curl
  $SUDO install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | $SUDO gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | $SUDO tee /etc/apt/sources.list.d/docker.list >/dev/null
  $SUDO apt-get update
  $SUDO apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
$COMPOSE version >/dev/null || die "Falta docker compose plugin"

if [ -n "$REPO_URL" ] && [ ! -d "$APP_DIR/.git" ]; then
  log "Clonando repositorio"
  $SUDO mkdir -p "$APP_DIR"
  $SUDO chown -R "$(id -u):$(id -g)" "$APP_DIR"
  git clone "$REPO_URL" "$APP_DIR"
fi
[ -f "$APP_DIR/Dockerfile" ] || die "No existe $APP_DIR/Dockerfile; define APP_DIR o REPO_URL"

cd "$APP_DIR"
log "Preparando volúmenes"
mkdir -p data backups deploy/letsencrypt deploy/certbot-www
chmod 700 deploy/letsencrypt
[ "$(id -u)" -eq 0 ] || $SUDO chown -R 1000:1000 data

if ss -ltn '( sport = :80 )' 2>/dev/null | grep -q LISTEN || systemctl is-active --quiet nginx; then
  log "Nginx del host detectado: modo host-nginx"
  $COMPOSE up -d app
  if ! command -v certbot >/dev/null 2>&1; then
    $SUDO apt-get install -y certbot python3-certbot-nginx
  fi
  $SUDO cp deploy/nginx-host.conf "/etc/nginx/sites-available/$DOMAIN"
  $SUDO ln -sf "/etc/nginx/sites-available/$DOMAIN" "/etc/nginx/sites-enabled/$DOMAIN"
  $SUDO nginx -t
  $SUDO systemctl reload nginx
  log "Emitiendo/renovando certificado Let's Encrypt (Nginx del host)"
  $SUDO certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$EMAIL" --redirect
  $SUDO nginx -t && $SUDO systemctl reload nginx
else
  log "Servidor sin Nginx en 80: modo edge (contenedor Nginx)"
  if [ ! -f "deploy/letsencrypt/live/$DOMAIN/fullchain.pem" ]; then
    log "Emitiendo certificado inicial Let's Encrypt (standalone)"
    docker run --rm -p 80:80 \
      -v "$PWD/deploy/letsencrypt:/etc/letsencrypt" \
      -v "$PWD/deploy/certbot-www:/var/www/certbot" \
      certbot/certbot certonly --standalone --non-interactive --agree-tos \
      -m "$EMAIL" -d "$DOMAIN"
  fi
  $COMPOSE --profile edge up -d --build
  ( $SUDO crontab -l 2>/dev/null || true; echo "0 3 * * * cd $APP_DIR && docker run --rm -v $APP_DIR/deploy/letsencrypt:/etc/letsencrypt -v $APP_DIR/deploy/certbot-www:/var/www/certbot certbot/certbot renew --webroot -w /var/www/certbot --quiet && docker compose --profile edge exec nginx nginx -s reload" ) | $SUDO crontab -
fi

log "Programando backup diario"
( $SUDO crontab -l 2>/dev/null | grep -vF "$APP_DIR/deploy/backup.sh" || true; echo "0 3 * * * cd $APP_DIR && ./deploy/backup.sh >> $APP_DIR/backups/backup.log 2>&1" ) | $SUDO crontab -

log "Comprobando servicio"
sleep 3
# El resolver local (AdGuard) puede tardar en ver el cambio; comprobamos por IP.
curl -fsS -A 'Mozilla/5.0' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/health" >/dev/null || die "No responde https://$DOMAIN/health"
log "Purgando caché de build de Docker"
docker builder prune -f >/dev/null 2>&1 || true

log "Desplegado: https://$DOMAIN"
