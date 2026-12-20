#!/usr/bin/env bash
# Short test of the finished image before it is uploaded (spec 040). Only
# placeholders, no real database. Usage: scripts/image-test.sh <image> [commit]
set -euo pipefail

image="$1"
commit="${2:-}"
prefix="kp-image-test-$$"

aufraeumen() {
  docker rm -f "$prefix-production" "$prefix-preview" > /dev/null 2>&1 || true
}
trap aufraeumen EXIT

fehler() {
  echo "::error::$1"
  docker logs --tail 30 "$prefix-production" 2>&1 || true
  docker logs --tail 30 "$prefix-preview" 2>&1 || true
  exit 1
}

starten() { # name, further docker options
  local name="$prefix-$1"
  shift
  docker run -d --name "$name" --memory 512m -p 127.0.0.1::3000 \
    -e DATABASE_URL=postgresql://test:test@localhost:5432/test \
    -e AUTH_SECRET=nur-fuer-den-kurztest -e AUTH_TRUST_HOST=true "$@" "$image" > /dev/null
}

adresse() {
  echo "http://$(docker port "$prefix-$1" 3000/tcp | head -n 1)"
}

warten() { # until the HEALTHCHECK of the image is green
  local status=""
  for _ in $(seq 1 60); do
    status=$(docker inspect -f '{{.State.Health.Status}}' "$prefix-$1" 2> /dev/null || echo weg)
    [ "$status" = healthy ] && return 0
    [ "$status" = unhealthy ] && break
    sleep 1
  done
  fehler "Container $1 wird nicht gesund (Stand: $status)"
}

status() { curl -s -o /dev/null --max-time 20 -w '%{http_code}' "$1"; }

erwarte() { # text, expected, actual
  [ "$2" = "$3" ] || fehler "$1: erwartet $2, bekommen $3"
  echo "ok: $1 ($3)"
}

starten production -e APP_ENV=production -e ENABLE_DEV_LOGIN=1
starten preview -e APP_ENV=preview -e ENABLE_DEV_LOGIN=1
warten production
warten preview
production=$(adresse production)
preview=$(adresse preview)

erwarte "Production: /login" 200 "$(status "$production/login")"
erwarte "Production: Startseite ohne Datenbank" 200 "$(status "$production/")"
erwarte "Production: /dev/login gesperrt" 404 "$(status "$production/dev/login")"
erwarte "Production: Logo verkleinert" 200 "$(status "$production/_next/image?url=%2Fmlfm-logo.png&w=96&q=75")"
erwarte "Vorschau: /dev/login" 200 "$(status "$preview/dev/login")"

html=$(curl -s --max-time 20 "$preview/dev/login" || true)
case "$html" in
  *">Dev-Login</h1>"*) echo "ok: Vorschau zeigt den Dev-Login" ;;
  *) fehler "Vorschau zeigt den Dev-Login nicht" ;;
esac

if [ -n "$commit" ]; then
  html=$(curl -s --max-time 20 "$production/login")
  case "$html" in
    *"data-dpl-id=\"$commit\""*) echo "ok: Commit steht im HTML" ;;
    *) fehler "Commit $commit fehlt im HTML von /login" ;;
  esac
fi

erwarte "Benutzer ohne Root-Rechte" node "$(docker exec "$prefix-production" id -un)"
erwarte "Keine .env-Dateien im Image" "" "$(docker exec "$prefix-production" node -e '
  const { readdirSync } = require("node:fs");
  console.log(readdirSync(".", { recursive: true }).filter((f) => /(^|\/)\.env[^/]*$/.test(f)).join(" "));')"
