# Deployment

GiftCityDekho runs on a VPS behind a Cloudflare tunnel. **Every merge to `main` deploys it.** No
deployment to the server has happened yet and the workflows have not run on GitHub. The deploy script was
rehearsed on Ubuntu 26.04 with Compose 5.5.1, as a user other than the app's: first deploy, update with an
encrypted backup, a failing migration, a version that crashes and one that never answers.

## How a deploy works

`.github/workflows/deploy.yml`:

1. The checks in `ci.yml` (typecheck, lint, tests, database tests). Pull requests also get a trial image
   build (`pr-image.yml`).
2. GitHub builds the image and pushes it to `ghcr.io/pikoruarealty/giftcitydekho:sha-<commit>`. The build
   reads no database.
3. Over SSH it copies `compose.prod.yml` and `deploy/deploy.sh` to `~/giftcitydekho` and runs the script:
   pull, back up the database, migrate, start, health check. If the new version does not start, the
   previous one is started again.

A normal deploy dropped requests for about a second in the rehearsal. A version that crashes is replaced by
the previous one in about 20 seconds; one that runs but never answers takes about two and a half minutes. Migrations only go forward: to undo one,
restore the backup taken before it.

## What runs

`compose.prod.yml`: the app on `127.0.0.1:3100` and its own Postgres 17, which publishes no port. Uploaded
files stay on the server in `~/giftcitydekho/uploads` and `private-files`. Run **one copy** of the app.
Pictures of brochure pages are drawn when first viewed and kept in the container's `.cache/`: they need no
backup and are drawn again after a deploy.

## Set up once

### 1. A deploy user (on the server, as root)

```bash
adduser --disabled-password --gecos '' deploy
usermod -aG docker deploy        # note: the docker group is as powerful as root
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
```

On your own machine make a key used for nothing else, without a passphrase:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/giftcitydekho_deploy -N '' -C github-deploy
```

Put the `.pub` line in `/home/deploy/.ssh/authorized_keys` (owner `deploy`, mode 600).

### 2. GitHub (Settings, Secrets and variables, Actions)

| Name              | Kind     | Value                                             |
| ----------------- | -------- | ------------------------------------------------- |
| `VPS_HOST`        | secret   | The server's IP                                   |
| `VPS_PORT`        | secret   | SSH port, usually 22                              |
| `VPS_USER`        | secret   | `deploy`                                          |
| `VPS_SSH_KEY`     | secret   | The whole private key file                        |
| `VPS_KNOWN_HOSTS` | secret   | `ssh-keyscan -p 22 <ip>`; check it is your server |
| `SITE_URL`        | variable | `https://giftcitydekho.com`, built into the image |

### 3. Files on the server, in `/home/deploy/giftcitydekho`

Create these as the deploy user (`su - deploy`), so that it can read them.

- `.env` from `deploy/env.example`, and `.env.app` from `deploy/env.app.example`. `chmod 600` both.
- `handover/gift-catalogue.dump` and `handover/gift-files.tar.gz`, made with `bun run handover`.

The first deploy restores those into the empty database. Later deploys never touch them: the server holds
the real data from then on. Then make the first admin, sign in at `/admin` and set up the authenticator:

```bash
cd ~/giftcitydekho
read -rsp 'Admin password (12+ characters): ' ADMIN_PASSWORD; export ADMIN_PASSWORD
docker compose -f compose.prod.yml run --rm -e ADMIN_EMAIL=you@example.com -e ADMIN_PASSWORD app bun run admin:create
unset ADMIN_PASSWORD
```

### 4. Cloudflare

- On the tunnel, add the public hostname `giftcitydekho.com` pointing to `http://localhost:3100`.
- Redirect `giftcitydekho.in` to `giftcitydekho.com` with a redirect rule (one site address, one sign-in).
- Until the site may be public, put Cloudflare Access in front of it.

`TRUST_CLOUDFLARE_IP=1` in `.env.app` makes the app's attempt limits use Cloudflare's visitor address.
Keep port 3100 on `127.0.0.1`: anyone who could reach it directly could fake that address.

## Running things on the server

```bash
cd ~/giftcitydekho
docker compose -f compose.prod.yml ps
docker compose -f compose.prod.yml logs --tail 100 app
docker compose -f compose.prod.yml run --rm app bun run rera:refresh   # the maintenance scripts
docker compose -f compose.prod.yml up -d                               # after editing .env.app
```

To go back to an older version: `bash deploy.sh ghcr.io/pikoruarealty/giftcitydekho:sha-<commit>`. For a
private image, the server must be logged in to `ghcr.io` to pull one it no longer has.

## Backups

Each deploy saves the database in `~/giftcitydekho/backups` (the last 10), encrypted only if
`BACKUP_PUBLIC_KEY` is set in `.env`. That is **not** a backup plan: nothing runs nightly and nothing leaves
the server. The dump holds visitors' names and phone numbers, so encrypt it (rule 6 of the DPDP Rules).
With [age](https://age-encryption.org), keeping the private key off the server, nightly:

```bash
docker compose -f compose.prod.yml exec -T db pg_dump -U gift -d gift -Fc | age -r <public key> > backup-$(date +%F).dump.age
docker compose -f compose.prod.yml exec -T app tar -cz uploads private-files | age -r <public key> > backup-files-$(date +%F).tar.gz.age
```

Copy both **off the server**, keep them at least a year, and try a restore now and then: decrypt with
`age -d -i key.txt`, restore into an empty database with `pg_restore -U gift -d gift --no-owner`, and unpack
the files. Encrypt the server's disk as well if the host offers it.

## Daily privacy clean-up

Removes data whose time is up (`docs/privacy-operations.md`). Add to the deploy user's crontab:

```
30 2 * * * cd ~/giftcitydekho && docker compose -f compose.prod.yml run --rm -T app bun run privacy:retention >> retention.log 2>&1
```

With `--dry-run` it only counts.

## CRM

Enquiries and visits go to PIKORUA's CRM; their statuses come back to the Enquiries screen.

1. In `.env.app`: `CRM_URL=https://crm.pikoruarealty.com/api/v1/gift-listings`, `CRM_API_SECRET` (the
   production key) and `CRM_WEBHOOK_SECRET` (`openssl rand -hex 32`). Then
   `docker compose -f compose.prod.yml up -d`.
2. Give the CRM developer the webhook secret and the address `https://<domain>/api/webhooks/crm`.
3. Check the key, then see what is waiting, before anything is sent:
   `docker compose -f compose.prod.yml run --rm -T app bun run crm:sync --health`
   `docker compose -f compose.prod.yml run --rm -T app bun run crm:sync --dry-run`
   Everything already stored goes on the first real run: delete test enquiries first.
4. **Every five minutes**, in the deploy user's crontab (retries, opt-outs, deletions, missed reports):

```
*/5 * * * * cd ~/giftcitydekho && docker compose -f compose.prod.yml run --rm -T app bun run crm:sync >> crm.log 2>&1
```

A new lead is also sent the moment it arrives, as is a visit the visitor moves or cancels.

With the same three values the site also reads visit times and project advisors from the CRM, and
reports Call and WhatsApp taps. Set these up in the CRM: visiting hours, holidays and notice period (with
no times it offers our own hours, `lib/config/visits.ts`), and the advisors to show (with none,
`lib/config/site.ts`).

## Alerts

The templates to submit, with their wording in three languages, variables, samples and buttons, are in
`docs/whatsapp-templates.md`.

Visitors can ask to be told when a project newly matches their search. Each way of sending appears on
the site only once it is set up.

1. **WhatsApp templates** (WhatsApp Manager): `gcd_alert_set`, `gcd_alert_match`, `gcd_alert_matches`,
   with these body values in order:
   - `gcd_alert_set`: the search.
   - `gcd_alert_match`: project, what matches, location, price, the search. Button address
     `https://<domain>/projects/{{1}}` (`/hi/projects/` and `/gu/projects/` in Hindi and Gujarati),
     then a quick reply "Stop alerts".
   - `gcd_alert_matches`: how many, first project, what matches, price, the search. Button
     `https://<domain>/alerts/{{1}}`, then "Stop alerts".
   - Give `gcd_alert_match` and `gcd_alert_matches` the footer "Not investment advice." (Hindi:
     "यह निवेश सलाह नहीं है।", Gujarati: "આ રોકાણ સલાહ નથી."). No code or env change.
2. In the server's env file: the three `WHATSAPP_ALERT_*_TEMPLATE` names, `WHATSAPP_ALERT_LANGUAGES`,
   `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `SMS_PROVIDER=whatsapp`.
3. **"STOP" replies:** in the Meta app's WhatsApp settings, set the webhook to
   `https://<domain>/api/webhooks/whatsapp` with the verify token you put in
   `WHATSAPP_WEBHOOK_VERIFY_TOKEN`, subscribe to `messages`, and set `WHATSAPP_APP_SECRET`.
4. **Email:** verify the sending address and domain in Brevo, then set `BREVO_API_KEY` and
   `ALERT_EMAIL_FROM`.
5. `NEXT_PUBLIC_SITE_URL` must be the real address: emails link to it.
6. **The daily job**, in the deploy user's crontab (11:00 India time on a server set to UTC):

```
30 5 * * * cd ~/giftcitydekho && docker compose -f compose.prod.yml run --rm -T app bun run alerts:send >> alerts.log 2>&1
```

With `--dry-run` it only counts.

## Project updates

Visitors can follow a project: construction progress and site photos from GujRERA, price, and rent or
lease. It uses the same keys as alerts, plus its own WhatsApp templates.

1. **WhatsApp templates** (WhatsApp Manager), body values in order:
   - `gcd_follow_set`: project.
   - `gcd_project_update`: project, what is new, the date. Button address
     `https://<domain>/projects/{{1}}` (`/hi/projects/`, `/gu/projects/`), then a quick reply
     "Stop alerts".
   - `gcd_project_update_photo` (optional): the same with an **image header**. Without it, WhatsApp
     updates go without the photo.
   - Give both update templates the same "Not investment advice." footer as the alert ones.
2. In the env file: `WHATSAPP_FOLLOW_SET_TEMPLATE`, `WHATSAPP_UPDATE_TEMPLATE`,
   `WHATSAPP_UPDATE_PHOTO_TEMPLATE`. Email needs only the Brevo keys.
3. **GujRERA checks** run each quarter in the `jobs` service (below): no crontab line. If you added one for
   `updates:check`, remove it. It only drafts; a person publishes each update in the admin ("Updates"),
   where "Check GujRERA now" does the same on demand.

Published updates go out with the daily `alerts:send` job above. Site photos are saved in `uploads/`,
so they are covered by its backup.

## News, rules and events

The `jobs` service reads the sources every hour. Runs after migration `0033`.

| Source            | What to set up                                                |
| ----------------- | ------------------------------------------------------------- |
| IFSCA, PIB        | nothing                                                       |
| GIFT City         | nothing (giftgujarat.in's public address, no key)             |
| Google Alerts     | paste each alert's RSS feed address in the admin, "News"      |
| PropShort         | `PROPSHORT_API_TOKEN` in the env file                         |
| Events (paid, AI) | `OPENROUTER_API_KEY` and `OPENROUTER_NEWS_MODEL`; cap the key |

**Google Alerts**, once, signed in to a company Google account:

1. Open google.com/alerts and type `"GIFT City"` (with the quotes) in the box at the top.
2. "Show options": How often "As-it-happens", Sources "Automatic", Language "English", Region "Any
   region", How many "Only the best results", Deliver to "RSS feed".
3. "Create alert". An RSS icon appears beside it under "My alerts": right-click it, "Copy link address".
4. Repeat for `"GIFT IFSC"`, `IFSCA` and `"GIFT City" conference OR summit OR expo`.
5. Paste the addresses in the admin, "News", at the foot, one on each line. "Save feeds", then "Read now".

`OPENROUTER_NEWS_MODEL=deepseek/deepseek-v4.1-flash-1214` was tried on 2026-12-31 (about US$0.001 for
five reads).

An alert item is kept only when its headline names GIFT City, GIFT IFSC, IFSCA or IIBX; the next read
also dismisses waiting items that do not.

The admin's "News" screen shows how each source did at the last read, and has "Read now".

## Articles

Runs after migration `0035`. The `jobs` service drafts one twice a week when there is something new; a
person publishes in the admin, "Articles". Paid: `OPENROUTER_API_KEY` and `OPENROUTER_ARTICLE_MODEL`
(empty leaves drafting off; articles can still be written by hand). Cap the key in OpenRouter.

## Newsletter

Runs after migration `0036`. The `jobs` service decides whether an issue goes and sends it; no one presses
send. It needs `BREVO_API_KEY` and `ALERT_EMAIL_FROM`; without them the sign-up is hidden and nothing is
sent. Its links use the site address built into the image (the `SITE_URL` variable): don't set
`NEXT_PUBLIC_SITE_URL` to anything else in `.env.app`. Rules: at most one a fortnight, only when enough
is new (`lib/newsletter/rules`), 9 am to 7 pm India time, at most 100 emails a day. The admin's
"Newsletter" screen shows what the next one would hold, past issues, and "Pause sending".

## Sponsored banners

Runs after migration `0037`; nothing to set up. Banners are added in the admin, "Ads", and their pictures
are saved in `uploads/`, so they are covered by its backup.

## What updates by itself

The `jobs` service in `compose.prod.yml` starts with every deploy and needs no set-up. It looks every
15 minutes for what is due (`data/jobs.ts`), and a job that failed is tried again after 2 hours.

| What                                             | Goes live                  |
| ------------------------------------------------ | -------------------------- |
| Units, booking counts and sale figures (GujRERA) | at once, unless held       |
| Construction progress and site photos (GujRERA)  | when a person publishes it |
| News and events (above)                          | IFSCA and PIB at once      |

Both come from the same quarterly return, so they are read together, once a day, but only for the
registrations whose turn it is (`lib/rera/filing-schedule`):

| Case                                         | Next read                                        |
| -------------------------------------------- | ------------------------------------------------ |
| A quarter has ended                          | 10 days after (10 Jan, 10 Apr, 10 Jul, 10 Oct)   |
| The return is not in yet                     | every 2 days; weekly after 60 days               |
| The return is in                             | once more 20 days after it was filed, then waits |
| The developer's final return ("Q-E") is in   | once a quarter                                   |
| Nothing filed for over a year                | once a quarter                                   |
| Held, or read without values                 | every 2 days; weekly after 60 days               |
| A new registration, or a newly published one | the next day's run, then daily until it files    |

A filing that looks wrong (no units, many unreadable rows, the number of units or of booked units
moving a lot, or an older date) is held: the last good one stays until someone presses "Use the new
filing" in the admin ("GujRERA units"), which also shows when each job last ran.

```bash
docker compose -f compose.prod.yml logs --tail 50 jobs
docker compose -f compose.prod.yml run --rm -T app bun run inventory:check   # read units now
```

## Assistant

The GIFT City assistant (`/guide/ask`) is off until `OPENROUTER_ASSISTANT_MODEL` and
`OPENROUTER_API_KEY` are set. `ASSISTANT_DAILY_USD` caps a day's spend (1 when empty); it is counted in
memory, so also set a credit limit on the key in OpenRouter. Behind Cloudflare set
`TRUST_CLOUDFLARE_IP=1`, so the per-visitor limit sees each visitor.

## Floors from brochures

Commercial and mixed projects whose brochure is already on the server can have it read for what is
on which floor. Paid (about US$0.10 to US$0.15 a brochure, needs `OPENROUTER_API_KEY`). Run after
migration `0029`.

```bash
docker compose -f compose.prod.yml run --rm -T app bun run floors:read                  # list and cost
docker compose -f compose.prod.yml run --rm -T app bun run floors:read --run --limit 2  # try two
docker compose -f compose.prod.yml run --rm -T app bun run floors:read --run            # the rest
```

It only adds suggestions, keeps each as it arrives (stop and run again at will) and skips what is
done, a brochure that gave no floors included: add `--again` to read those again. It prints why any
line was left out. In the admin, each project then shows "Floors have been read from the brochure": check them
against the table, copy what is right and press "Publish changes".

## Attaching the brochures we have

The `brochures/` folder is on the developer's computer only: neither git nor a deploy carries it.
`brochures/attach/` there holds one file per project, named by its short name, under 25 MB. Copy it to
the server, then:

```bash
# on the computer that has the files
scp -r brochures/attach root@<server>:~/brochures-attach
# on the server, in ~/giftcitydekho
docker compose -f compose.prod.yml run --rm -T -v ~/brochures-attach:/brochures app bun run brochures:attach /brochures        # list
docker compose -f compose.prod.yml run --rm -T -v ~/brochures-attach:/brochures app bun run brochures:attach /brochures --run  # attach
```

A project that already has a brochure is left alone. Publish changes for the published ones it names.
Verified visitors can read an attached brochure; "Leave out pages" on the brochure's admin screen
removes a page from it.

## RERA area (balcony and terrace from GujRERA)

Adds the balcony and terrace area GujRERA files to what was already saved from it. Free, safe to run
again, changes no carpet figure. Run once after migration `0032`.

```bash
docker compose -f compose.prod.yml run --rm -T app bun run rera:areas
```

Unit lists show it at once. Unit types and floor tables show it after "Publish changes": the script
names the projects. "Fetch from GujRERA" and the unit job add it by themselves from then on.

## Unit names and sources

A home is named by its configuration, never its size. GujRERA states no bedrooms, so names come from the
brochure or from a person. After the brochures are attached and `rera:areas` has run:

```bash
docker compose -f compose.prod.yml run --rm -T app bun run units:name                  # list only, free
docker compose -f compose.prod.yml run --rm -T app bun run units:name --run            # rename, and name from brochures already read
docker compose -f compose.prod.yml run --rm -T app bun run units:name --read --again   # brochures worth reading again, and the cost
docker compose -f compose.prod.yml run --rm -T app bun run units:name --read --again --run
docker compose -f compose.prod.yml run --rm -T app bun run sources:correct             # list, then add --run
```

Sizes no reading can match, checked by hand against brochure plans (Vida, Stella, Sobha Elysia), are
named by a free script that fills only homes with no configuration, and removes three unit types that are
not homes. The list and what shows each one are in `scripts/name-confirmed.ts`:

```bash
docker compose -f compose.prod.yml run --rm -T app bun run units:confirmed          # list only
docker compose -f compose.prod.yml run --rm -T app bun run units:confirmed --run
```

Reading is paid. The home reader (`lib/ai/homes`) maps every home and reads each on its own, so it
costs more than the single question did: about US$0.30 to US$1 a brochure, never over
`BROCHURE_HOMES_CAP_USD` (2). Its answers are kept in `private-files/.answers`, so a second run pays only
for what was not answered. In the admin, "Read with AI" starts it and it goes on for several minutes.
The script ends with the homes it could not name and what their brochure said; they read "Apartment"
until a person chooses what each is on the project's Units tab. Doubtful matches wait there too. Then
publish changes.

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
- **Turn on "Always Use HTTPS"** in Cloudflare. The app sends its own security headers, a content policy
  included; do not add a second one in Cloudflare.
- No error alerts.
- Placeholder content is listed in `docs/ui-data-needs.md` under "Replace before real data".
- Most projects are drafts and are not shown until someone publishes them.
- RERA agent number, support email, social links and visiting hours are missing.
