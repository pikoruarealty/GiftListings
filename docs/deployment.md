# Deployment

How to put GiftCityDekho on a server. No deployment has happened yet.

The build, database set-up, data restore and page checks below were rehearsed on 2026-12-25 on a Windows
machine with Node 24.18 and Bun 1.3.14, against a throwaway database. The Linux-specific parts (systemd,
nginx, backups) are written from the code and have **not** been run.

## What runs

- One Next.js 16 server (`next start`).
- One Postgres 17 database. `docker-compose.yml` runs it, listening on `127.0.0.1:5434` only.
- Two folders inside the app folder that hold uploaded files: `uploads/` (pictures) and `private-files/`
  (brochures and price sheets, served only by signed, expiring links).

Run **one copy** of the app. Uploaded files are on the local disk and the page cache belongs to the process.
`uploads/` and `private-files/` must survive every redeploy.

## What you need that is not in git

| Item                           | From                | Notes                                                                                     |
| ------------------------------ | ------------------- | ----------------------------------------------------------------------------------------- |
| `handover/gift-catalogue.dump` | Bhavarth, privately | Zones, blocks, developers, projects (most are drafts). No admin accounts or visitor data. |
| `handover/gift-files.tar.gz`   | Bhavarth, privately | `uploads/` and `private-files/`.                                                          |
| Domain name                    | Owner               | HTTPS is required: admin cookies are secure-only.                                         |
| SMS provider keys              | Owner               | Without them the site is in test mode (see "Before the public sees it").                  |
| `OPENROUTER_API_KEY`           | Owner, optional     | Paid. Only for reading brochures with AI in the admin.                                    |

`bun run handover`, on the machine with the data, makes both files. Restore them once: after that the
server holds the real data and is edited through its own `/admin`. Restoring an older copy over it would
undo that work and drop its enquiries.

**Do not build a production database from migrations alone.** It has no zones, blocks or amenities, so no
project can be added. Restore the dump.

## Server requirements

Linux, Node 24, Bun 1.3.14, Docker with Compose, git, and a reverse proxy that does HTTPS. Outbound HTTPS is
needed (OpenStreetMap place search and routing, GujRERA imports, the SMS provider, and the day's exchange
rates from `open.er-api.com`; without that last one prices simply show in rupees). Memory and disk needs
have not been measured; the repository and its dependencies are the bulk of the disk use.

## Environment

Two files in the app folder, neither in git:

- `.env` is read by Docker Compose. It needs one line, `GIFT_DB_PASSWORD=...`. Set it **before** the first
  `docker compose up`: Postgres takes the password only when it creates its volume.
- `.env.local` is read by the app and its scripts. Start from `.env.example`.

| Variable               | Production value                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | `https://your-domain`. Baked in at build time: rebuild after changing it.                             |
| `DATABASE_URL`         | `postgres://gift:<password>@127.0.0.1:5434/gift`. Needed to build and to run.                         |
| `BETTER_AUTH_SECRET`   | 32+ random characters (`openssl rand -hex 32`). Changing it later breaks every admin's authenticator. |
| `BETTER_AUTH_URL`      | The same as the site URL, exactly.                                                                    |
| `SESSION_SECRET`       | 32+ random characters. Required once a real SMS provider is set.                                      |
| `SMS_PROVIDER`         | `whatsapp` or `2factor`, with that provider's variables from `.env.example`.                          |
| `OPENROUTER_API_KEY`   | Optional.                                                                                             |

Use hex passwords, so nothing in `DATABASE_URL` needs URL encoding.

## First deploy

```bash
git clone https://github.com/pikoruarealty/GiftListings.git /srv/giftcitydekho
cd /srv/giftcitydekho
# copy the two handover files into ./handover/, and create .env and .env.local (above)

bun install --frozen-lockfile          # not --production: the build and migrations use dev tools
docker compose up -d --wait db
docker update --restart unless-stopped giftcitydekho-db-1   # start again after a reboot

docker compose exec -T db pg_restore -U gift -d gift --no-owner --exit-on-error < handover/gift-catalogue.dump
tar -xzf handover/gift-files.tar.gz
bun run db:migrate                     # applies anything newer; keeps a copy of what is published
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='at least 12 characters' bun run admin:create
bun run build                          # after the restore, not before: pages are pre-built from the database
bun run start -H 127.0.0.1 -p 3100     # any free port
```

`admin:create` puts the password in your shell history; clear it, or prefix the command with a space if your
shell is set to skip those lines. Then open `/admin`, sign in, and set up the authenticator app. Keep the
backup codes.

## Keep it running

`/etc/systemd/system/giftcitydekho.service` (adjust the user and the path to `bun`):

```ini
[Unit]
Description=GiftCityDekho
After=network-online.target docker.service
Wants=network-online.target

[Service]
User=giftcitydekho
WorkingDirectory=/srv/giftcitydekho
ExecStart=/usr/local/bin/bun run start -H 127.0.0.1 -p 3100
Environment=NODE_ENV=production
Restart=always

[Install]
WantedBy=multi-user.target
```

The working directory matters: uploaded files and the PDF library are found relative to it.

## Reverse proxy

nginx, inside the HTTPS `server` block:

```nginx
client_max_body_size 30m;                       # admin uploads are up to 25 MB
location / {
    proxy_pass http://127.0.0.1:3100;
    proxy_set_header Host $host;                # server actions reject a mismatched host
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;   # replace, never append: rate limits trust this
}
```

Behind Cloudflare, set `X-Forwarded-For` from `CF-Connecting-IP`, and make sure the origin cannot be reached
around Cloudflare. On a server that already hosts other sites, add a site for this one and pick a free port.

## Updating

There is a short outage while it builds: building into `.next` under a running server breaks it.

```bash
# back up first (below)
sudo systemctl stop giftcitydekho
git pull
bun install --frozen-lockfile
bun run db:migrate
bun run build
sudo systemctl start giftcitydekho
```

Migrations only go forward. To go back after one has run, restore the backup taken before it.

**A server set up before 2026-12-25** ran under the project's earlier name, `gift-listings`, and its data
sits in that volume. Copy it once, before `docker compose up` on the newer code, or the site comes up
empty:

```bash
docker compose -p gift-listings down
docker volume create giftcitydekho_db-data
docker run --rm -v gift-listings_db-data:/from:ro -v giftcitydekho_db-data:/to postgres:17-alpine cp -a /from/. /to/
```

Its folder and service can keep their old names.

## Backups

Nothing is set up. The dump holds visitors' names and phone numbers, so encrypt it before it is stored
(rule 6 of the DPDP Rules). With [age](https://age-encryption.org), keeping the private key off the server,
nightly:

```bash
docker compose exec -T db pg_dump -U gift -d gift -Fc | age -r <public key> > backup-$(date +%F).dump.age
tar -cz uploads private-files | age -r <public key> > backup-files-$(date +%F).tar.gz.age
```

Copy both **off the server**, keep them at least a year, and try a restore now and then: decrypt with
`age -d -i key.txt`, restore into an empty database with the `pg_restore` line above, unpack the files and
rebuild. Encrypt the server's disk as well if the host offers it.

## Daily privacy clean-up

Removes data whose time is up (`docs/privacy-operations.md`). One cron line for the app's user:

```
30 2 * * * cd /srv/giftcitydekho && /usr/local/bin/bun run privacy:retention >> retention.log 2>&1
```

`bun run privacy:retention --dry-run` only counts.

## Never on the server

- `bun run db:seed` wipes the catalogue and reloads only what is in git (zones, blocks and two projects).
- `bun run test:db` is for development.

## Check after deploying

- `/`, `/listings`, `/blocks`, `/developers`, `/sitemap.xml`, one project and one block page return 200.
- A made-up project address returns 404.
- `/admin` asks for sign-in; publish a change and see it on the public page.
- A brochure download sends a real code.

## Before the public sees it

These are open today. Keep the site private (proxy password or IP allow list) until they are settled.

- **Test mode.** With no `SMS_PROVIDER`, the code is `123456` for everyone, so anyone can download the
  gated files, and enquiry numbers are unproven.
- **Codes go out by WhatsApp** (the plan). Set `SMS_PROVIDER=whatsapp` with `WHATSAPP_ACCESS_TOKEN`,
  `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME` (an approved authentication template) and
  `SESSION_SECRET`. Visitors can be in any country and each message costs money, so set a spending limit
  in Meta. If `TWO_FACTOR_API_KEY` is also set, a refused WhatsApp send falls back to SMS.
- **Privacy and legal pages are drafts** waiting for a lawyer, and PIKORUA's legal name, address and
  privacy contact are not filled in (`lib/config/privacy.ts`). See `docs/privacy-operations.md`.
- **Redirect HTTP to HTTPS** at the proxy. The app sends its own security headers, a content policy
  included; do not add a second one at the proxy.
- No error alerts.
- Placeholder content is listed in `docs/ui-data-needs.md` under "Replace before real data".
- Most projects are drafts and are not shown until someone publishes them.
- RERA agent number, support email, social links and visiting hours are missing.
