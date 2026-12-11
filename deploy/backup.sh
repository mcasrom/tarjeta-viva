#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
DB_PATH="${DB_PATH:-$APP_DIR/data/cards.db}"
BACKUP_DIR="${BACKUP_DIR:-$APP_DIR/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
TMP="${TMPDIR:-/tmp}/tarjeta-viva-${STAMP}.db"

mkdir -p "$BACKUP_DIR"
trap 'rm -f "$TMP"' EXIT

if [ ! -f "$DB_PATH" ]; then
  echo "backup: no existe $DB_PATH" >&2
  exit 1
fi

# .backup crea una copia consistente aunque SQLite esté en WAL.
if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$TMP'"
else
  cp "$DB_PATH" "$TMP"
  echo "backup: sqlite3 no disponible; copia directa sin checkpoint WAL" >&2
fi

gzip -9 -c "$TMP" > "$BACKUP_DIR/cards-$STAMP.sqlite3.gz"
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'cards-*.sqlite3.gz' -mtime +6 -delete
if [ -d "$APP_DIR/uploads" ]; then
  tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" -C "$APP_DIR" uploads
  find "$BACKUP_DIR" -maxdepth 1 -type f -name 'uploads-*.tar.gz' -mtime +6 -delete
  echo "backup: $BACKUP_DIR/uploads-$STAMP.tar.gz"
fi
echo "backup: $BACKUP_DIR/cards-$STAMP.sqlite3.gz"
