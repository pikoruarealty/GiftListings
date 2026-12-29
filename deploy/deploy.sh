#!/usr/bin/env bash
# Switches the server to an image. Run in the folder holding compose.prod.yml, .env and .env.app:
#   bash deploy.sh ghcr.io/pikoruarealty/giftcitydekho:sha-<commit>
# With REGISTRY_USER set, a registry token is read from stdin.
set -Eeuo pipefail

image=${1:?usage: deploy.sh <image>}
cd "$(dirname "$0")"
umask 077

say() { printf '\n== %s\n' "$*"; }
fail() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }
compose() { docker compose -f compose.prod.yml "$@"; }
setting() { sed -n "s/^$1=//p" .env | tail -1; }
query() { compose exec -T db psql -U gift -d gift -Atc "$1"; }

[ -f .env ] || fail ".env is missing (see deploy/env.example)."
[ -f .env.app ] || fail ".env.app is missing (see deploy/env.app.example)."

say "Fetching $image"
if [ -n "${REGISTRY_USER:-}" ]; then
  # A login of its own, so other projects' registry logins on this server are left alone.
  login=$(mktemp -d)
  trap 'rm -rf "$login"' EXIT
  DOCKER_CONFIG=$login docker login ghcr.io -u "$REGISTRY_USER" --password-stdin >/dev/null
  DOCKER_CONFIG=$login docker pull -q "$image"
else
  docker image inspect "$image" >/dev/null 2>&1 || docker pull -q "$image"
fi

previous=$(setting APP_IMAGE)
export APP_IMAGE=$image
mkdir -p uploads private-files backups

say "Starting the database"
compose up -d --wait db

# Asked on its own line: a failed query must stop here, not pass for an empty database.
project_table=$(query "select to_regclass('public.project')")

if [ -z "$project_table" ]; then
  say "Empty database: restoring the handover files"
  dump=handover/gift-catalogue.dump
  files=handover/gift-files.tar.gz
  [ -f "$dump" ] && [ -f "$files" ] || fail "First deploy: put $dump and $files here, then run again."
  # The files first: if they fail, the database is still empty and this runs again.
  compose run --rm --no-deps -T --user root app tar -xzf - <"$files"
  # All or nothing, so a failed restore can be retried.
  compose exec -T db pg_restore -U gift -d gift --no-owner --single-transaction <"$dump"
else
  say "Backing up the database"
  backup=backups/db-$(date +%F-%H%M%S).dump
  key=$(setting BACKUP_PUBLIC_KEY)
  if [ -n "$key" ]; then
    command -v age >/dev/null || fail "BACKUP_PUBLIC_KEY is set but age is not installed."
    compose exec -T db pg_dump -U gift -d gift -Fc | age -r "$key" >"$backup.age"
  else
    echo "WARNING: backup is not encrypted (set BACKUP_PUBLIC_KEY in .env)."
    compose exec -T db pg_dump -U gift -d gift -Fc >"$backup"
  fi
  ls -1t backups/db-* | tail -n +11 | xargs -r rm --
fi

# The app runs as user 1000, which need not be the user deploying. Every time, so a deploy that
# stopped half way is put right by the next.
compose run --rm --no-deps -T --user root app chown -R node:node uploads private-files

say "Migrating"
compose run --rm --no-deps -T app bun run db:migrate

say "Starting the new version"
if ! compose up -d --no-build --wait --wait-timeout 180 app; then
  compose logs --tail 50 app || true
  [ -n "$previous" ] || fail "The new version did not start, and there is none to go back to."
  say "Going back to $previous"
  APP_IMAGE=$previous compose up -d --no-build --wait --wait-timeout 180 app
  fail "The new version did not start; the previous one is running. Migrations stay applied."
fi

# Only once the app is up, so both run the same version. A failure here leaves the site running.
compose up -d --no-build jobs || echo "WARNING: the jobs service did not start: figures will not update."

# Remembered, so a plain `docker compose` command uses the same image.
{ grep -v '^APP_IMAGE=' .env || true; echo "APP_IMAGE=$image"; } >.env.new
mv .env.new .env

say "Removing old images (keeping 3)"
docker images "${image%:*}" --format '{{.Repository}}:{{.Tag}}' | tail -n +4 | { grep -vFx "$image" || true; } | xargs -r docker rmi || true

say "Deployed $image"
