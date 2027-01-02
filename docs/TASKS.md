# Tasks

## Resume here

**Where things stand** (2027-01-02): the F0 to F6 list and the leftovers (an alert at the end of "Help me
choose", "Other" units, admin screens checked, this list tidied) are built and merged to `main`, so live once
the deploy finishes, and not yet reviewed there. Rate graphs, side banners in four sizes and the new consent
name were merged the same day; the graphs show there once the `jobs` service has read the filings again
(within a day). Alerts for new rules and events are planned and wait for a yes.

**On the server** (`docs/deployment.md`; some may be done already, it cannot be seen from here):

- `.env.app`: `PROPSHORT_API_TOKEN`, `BREVO_API_KEY`, `ALERT_EMAIL_FROM`, `OPENROUTER_NEWS_MODEL`,
  `OPENROUTER_ARTICLE_MODEL=deepseek/deepseek-v4.1-flash-1214`, then
  `docker compose -f compose.prod.yml up -d app jobs`. Set `BACKUP_PUBLIC_KEY` (backups are unencrypted).
- Crontab: daily `alerts:send` and `privacy:retention`. Remove any `updates:check` line.
- Free: `brochures:attach`, `rera:areas`, `units:name --run`, `sources:correct`, and
  `units:name "Prana" "Accolade" "Reva" --read --again --run` (reuses saved answers).
- Paid: `units:name --read --again --run` for the projects not read yet.
- Once the last deploy is live: `inventory:check --accept "Prana" "Janaadhar Mangala" "Regalia II"`.
  Check that the `jobs` service is up.

**In the live admin:**

- "News": paste the Google Alerts feed addresses, review what waits. "Articles": review the drafts.
  "Updates": two GujRERA drafts (Regalia, Dream Heights).
- Per project: "Fetch from GujRERA", copy the brochure's floors (read for Narmada, Regalia, Shilp Centrica,
  Shivalik Curv, The Ganga, The Identity; check against the pages), choose homes on the Units tab, tick the
  doubtful names, then publish.
- `units:confirmed` was run on the server (2027-01-02, the file copied there and mounted, as it is not yet
  deployed): 28 sizes checked against brochure plans named (Vida 4, Stella 17, Sobha Elysia 3 more,
  Accolade 4) and the three "Other" unit types removed. Left: "Publish changes" in the admin, and the
  user's call on `--with-estimates` (6 Elysia sizes read from saleable areas, against the unit-name rule).
- Homes it leaves (the server's brochures read 2027-01-02): Stella 332 and 1,239 and Elysia 986 are on no
  plan; Avalon 1,218 is likely the "3 BHK Duplex" of the area table (carpet 1,253, no plan), for a person on
  the Units tab; Siban's brochure has no unit plans, North Sky has none on the server, Marina's has no floor
  plans (user).

**Waiting on others:** a Hindi and Gujarati reader; the lawyer (`docs/legal-review.md`, kept together for
later, add new points there); the CRM sandbox key; WhatsApp templates and number.

**To switch on the CRM:** the three `CRM_*` values, the webhook address given to its developer and the
five-minute cron (`docs/deployment.md`, "CRM"). Never run against the real CRM or its sandbox.

**Worth knowing:**

- From 2027-01-02 a project is uploaded only with a brochure that has floor plans (`CLAUDE.md`). Of the
  homes already up with no name: Siban's and Shilp North Sky's developers publish unit plans online and
  Accolade's calls the project 3 BHK; they are not to be gathered unless the user asks.
- Stella and Siban print no unit sizes and GujRERA states no bedrooms, so their homes stay "Apartment".
  Dalal Street's brochure names no floor numbers; Accolade, Marina, Prana and Savvy Pragya-1 print none.
- An upload that kept spinning on the live admin (2026-12-29) was never reproduced: if it happens again,
  note the file's size, the browser's Network tab and the server's `app` log.
- The user parked the step 1 questions (2026-12-23): don't raise them again for now. Open: ask Sobha or
  GIFTCL whether the 2021 buyer relaxation was extended (findings below).
- The code is on GitHub (pikoruarealty/GiftListings, public). The live server holds the master data.
- Admin: `ADMIN_EMAIL=... ADMIN_PASSWORD=... bun run admin:create` once, then `/admin` (needs
  `BETTER_AUTH_SECRET` in `.env.local`).
- Commit with no AI credit and push after each phase. A push to `main` deploys.
- To run: start Docker Desktop, `bun run db:up` (first time also `db:migrate`, `db:seed`), then
  `bun run dev`. Check with `typecheck`, `lint`, `test`, `test:db` and a build
  (`NEXT_DIST_DIR=.next-verify`).

Needed from the user (before launch):

- Real visiting hours (`lib/config/visits.ts` assumes 10 am to 6 pm, every day).
- Real popular searches: the list is made up, and also shows in the Home search bar.
- Real monthly rent and lease figures (today's are samples).
- Social media links and a support email for the footer (`lib/config/site.ts`).
- RERA agent registration number.

## Open

### Banners at the side, in sizes (asked 2027-01-02; built, to review)

"we can also keep ads in the right side in the articles page ... in this main news page too, keep it on the
side only, not in middle of content" and "the current size is too much, give me options to make different
sized ads too"

- [x] News, rules, events, article list and article pages: at the side from 1024px, after the content below.
- [x] Four sizes in the admin: wide, thin strip, square, tall. Checked 2027-01-02: tests, database tests,
      build, browser at 390, 1231 and 1536, a tall banner added through the admin on a database copy.
- [ ] From the user: review. Search results still show the banner among the cards: move it too?

### Alerts for new rules and events (asked 2027-01-02; planned, waiting for approval)

"we are also adding alerts to rules in the news section, events too, so give its template too and add a set
alert btn there too, for any new rule, for any new event or for a specific event"

- [x] WhatsApp templates written for these and for all that exist: `docs/whatsapp-templates.md`.
- [ ] 1. Buttons: "Set alert" on Rules (any new rule or circular), on Events (any new event), and on each coming
      event (a reminder the day before, and a message if its date or place changes).
- [ ] 2. WhatsApp or email, as for project alerts: number by code, address by link, own consent wording in three
      languages, unticked; "STOP" and a stop link.
- [ ] 3. At most one message a day; only what is listed after they sign up. Sent by the `jobs` service.
- [ ] 4. Admin list of who asked; privacy export, withdrawal, retention; privacy and disclaimer pages.

### Graphs in place of the GujRERA tables (asked 2027-01-02; G1 and G2 built, to review)

"the middle rate is not good and accurate, its 2026 rates are less than 2025, and remaining estimated price of
units is also way less than current price ... categorize by sizes or somehting like that"

"instead of figures in tables, lets just show each entries as a graph of trends ... different dimensions and
different graphs, like size vs price, units sold vs time, etc think through with all the data we have about
properties of past from these sources like rera ... on hovering show the data of that data point"

**Found** (current filings read 2027-01-02)

- The median is not the cause: it is close to the area-weighted average in most projects. The unbooked estimate
  is the developer's own figure (Siban 15,100 a sq ft carpet against 22,900 for 2026 agreements), and years
  differ by which units were booked, often on few of them.
- 5,232 of 8,558 booked units carry an agreement date, so one filing gives history back to 2019. Nine
  registrations date none: they get no graph over time. Construction history is quarterly from GujRERA.

**Plan** (stop after each phase). A point is always a group, never one unit; money needs 10 or more; no fitted
line, percentage rise or forecast; "booked", never "sold"; each graph dated, with its figures also as a table.
Our own SVG, no new library. Hover, tap on phones, and keyboard.

- [x] G1. Data: per use, agreements by quarter and rates by quarter, year and size (migration `0038`).
- [x] G2. Project page: rate over time, rate by size, units booked over time; estimate left off; "See as table".
      One rate graph switches between time and size (user, 2027-01-02). Merged and sent live. Checked: tests, database tests, build, browser at 390 and
      1440 on a database copy. The `jobs` service reads every filing again by itself after the deploy (up to a
      day); until then the section is hidden.
- [ ] G3. Booked and not booked by size and by floor; construction progress as a line.
- [ ] From the user: review. A native reader checks the Hindi and Gujarati.
- [ ] Later: drop the unused `rera_rate` table.

### Show only the layouts we have (asked 2027-01-02; built, to review)

"we are worrying too much about having all the unit's plan ... only show the plans that we have, and a small
note in the disclaimer that all the unit's plan may not be avaiable, contact us to get more information"

- [x] The project page lists offices, shops, and homes with a configuration or a floor plan. The other sizes
      are one line with "Chat with us", and the quotation and visit choices list the same homes. A line on the
      Disclaimer page. Sizes stay stored (cards, searches, counts). Branch `feature/known-layouts`.
      Checked 2027-01-02: typecheck, lint, tests, build, browser at 390 and 1440 on a database copy.
- [ ] From the user: review. A native reader checks the Hindi and Gujarati.
- No more plans are chased for the sizes left unnamed, and the Elysia estimates are not needed.
- [x] "why have we given developer website link?? we dont have to give that publicly" (2027-01-02): the
      button on developer pages is gone, and the address no longer leaves the server. Same branch.

### Quotations, virtual tour, lead tiers, news, articles, newsletter and ads (asked 2026-12-30; approved, F0 to F6 built)

**The user's words**

- "we want the same request quotation mechanism like the one propcompare has"
- "add an option to schedule a virtual tour, where we just get the details from customer like we get in all
  other cta and then say that our representative will get back to you for confirming timings and all that"
- "integrate lead qualification for which we may need user interaction analytics like the one propcompare has,
  through it, we can qualify the leads and categorise them in different tiers"
- "a section for blogs which will help for seo, the blogs should be auto generated, relevant to gift city, new
  topics everyday, auto write, find relevant real image, and upload it with sources, make ure we dont diverge
  too much, and dont start posting ai slop triggeriing that google's review which took off traffic from many
  websites due to regular ai generated content posting"
- "integrate our GCD with propshort, which is a real estate news platform, also one of our apps, so you can
  give me the specs for the apis needed to get all gift city related news from it"
- "the section where we got the news and events related to gift city, i dont see it anywhere on the website, so
  is that even working? and can also show it in an event calendar form"
- "setup google rss alerts for all gift city related alerts to show in that page"
- "if any regulatory updates are announced from goverment or IFSC, we can also show that, but need to figure
  out source for that"
- "newsletters can also be started in emails for the news that we get from above"
- "start ad listings in the future so need to figure out space for that and make its integration in admin panel
  to place ads at various places with banners and sponsored tags and all that, captions and stuff like a
  regular website or setup google ads or something like that, not sure rn"

- (added the same day) "when we read brochures for commercials, we need to see through the floor plans which floors
  has offices, restaurants, shops, showrooms/retail spaces, if full floor plate sizes are mentioned then we can
  also take that"
- (added the same day) "in the custom requirements, i said i want a commercial space of 50000 sqft, it keeps
  saying that we have one property offering 1lakh sqft, but it should be smart enough that if that property's
  owner wants then he can sell/lease half floor (50k sqft) to this customer, so it should try to connect that
  customer to that property through us"; "it shouldnt suggest splitting an office, bcz thats obvious, foor plates
  is a different thing, offices are different"

**Found** (2026-12-30)

- Events: `/events` works on the live site but is empty (none entered in the admin), and its links hide while
  it is empty. There has never been a news section.
- Vibrant Gujarat Global Summit: 10 to 12 January 2027 in several news reports, with a GIFT City programme.
  The official site blocks automated reading: a person confirms the dates there.
- PropCompare's quotation is a request, not a priced document: property, unit type (optional), remarks; one
  open request per property; the buyer can cancel; its own admin tab. It needs sign-in; here the code does it.
- PropCompare has visitor analytics (named events, funnel, visitor pages) but no lead scoring was found. It
  records unless the browser objects; this site's rule is stricter: nothing optional before "Accept".
- The CRM's lead kinds have no quotation or virtual tour, and no field for a score. It ignores unknown fields.
- Google's spam policy (read on its own page) names "using generative AI tools ... to generate many pages
  without adding value", and scraping or translating feeds into pages. AI help itself is not barred.
- IFSCA: no feed found, but its "New Section" page is readable and current (newest entry 2026-12-29); it mixes in
  tenders and careers. Its reuse terms are not checked.
- PIB (central government) has an RSS feed; its policy allows free reuse, accurate and with credit.
- eGazette, the SEZ site and GujRERA answer, but their notice pages were not studied.
- Google Alerts can deliver RSS. Whether its terms allow showing the feed on a business site is not confirmed.
- PropShort stories are summaries under 60 words with a link to the source; some pictures are AI drawings.

- Large spaces: the 1 lakh sq ft is Regalia II's "Typical floor plate", a line of text ("A corporate floor of
  100,000 sq ft is offered as a single office"). The matcher cannot read it, and the assistant sees only that line,
  not the floor table. Its plot is listed as 1.65 acres (about 71,900 sq ft), so one floor of 100,000 looks wrong or
  is another kind of area: ask the developer before sending anyone.
- The matcher joins units on one floor for a large ask but knows nothing of taking part of a floor, and calls any
  larger space "Size fits".
- The brochure reader returns unit types, not which floor has what. Floor tables come from GujRERA only, and the
  admin can only attach plans to them. There is no "restaurant" use.

**Decided** (user, 2026-12-30)

- Events are not typed in: "google rss -> news -> events (redirect to event news/website if available),
  everything with sources and as of dates". One approval publishes the news and its event.
- Quotation: a request PIKORUA answers. Virtual tour: its own button, "find a good place for it".
- Lead tiers Hot, Warm and Early, kept in our admin: "not send them to the crm for now". Browsing is recorded only
  after "Accept".
- IFSCA and PIB headlines go live by themselves (title, date, link); PropShort and Google Alerts items are approved.
- Articles: one or two a week, English first, approved in the admin. Newsletter every two weeks.
- Ads: anyone may advertise; managed in the admin.
- Part of a floor: from a quarter of it and at least 5,000 sq ft, "but always say that this is a suggestion to ask,
  not sure if the developer will agree to this". A whole floor sold as one office may be asked about; "dont split
  normal offices".
- Backfill: "make a script that i run on production to do all this new backfill think from brochure": more brochures
  were uploaded and published there.

**Phases** (stop after each)

- [x] F0. Replaced: events come from the news (F3).
- [x] F1. Request quotation (under the price) and virtual tour (on the photos): name, number, consent and code once;
      unit and remarks optional; the tour asks for no time; one open request of each per project; cancel in "My
      enquiries"; admin filters; sent to the CRM as "general" saying what it is. A cancelled one already in the CRM
      cannot be told there: the admin says so.
  - [ ] From the user: review. A native reader checks the Hindi and Gujarati.
- [x] F1b. Floors and large spaces (after F1, whose request form it uses):
  - Brochure reader, commercial and mixed: for each floor or run of floors, its use (office, shop, showroom,
    restaurant, other), units per floor, and the whole floor's size only if printed, with its kind of area (carpet,
    built-up, super built-up) and page. Read from the plans too; an unlabelled space is a doubt, never a guess.
  - Admin: the floor table can be edited; brochure and GujRERA stand side by side where they differ, and a person
    picks. A floor larger than its plot is questioned. New "restaurant" use and floor size fields (migration).
  - Each whole floor carries "Part of a floor: owner agrees / does not / not asked", the smallest part and the date.
  - Matching, once in `data/catalog/match`, for filters, `/requirements` and the assistant, in this order: a space
    of about that size; whole floors together; units side by side on one floor; part of a whole floor. An office,
    shop or showroom is never split. "Does not agree" is never suggested; kinds of area are never mixed.
  - Wording: "The whole floor is X. We can ask the owner about part of it", never that it is offered or free.
  - "Ask for this space" sends F1's request with the size, part and buy or lease filled in, so PIKORUA can ask the
    owner; the answer is recorded on the floor. `/requirements` itself still stores nothing.
  - The assistant is given the matcher's results and explains them; it does no sums of its own. Tests: 50,000
    against a 100,000 floor, against a 100,000 office, and an owner who said no.
  - Backfill script, run by the user on the server (paid, about $0.10 to $0.15 a brochure): reads the brochure each
    commercial or mixed project already has there, for floors only. Shows the list and cost first, `--limit 2` for a
    trial, skips what is done, can be stopped and run again, and only adds suggestions, so
    published pages do not change until a person ticks them and presses "Publish changes".
  - Being built on `feature/floors-large-spaces` (2026-12-30). Read this way (tell the user): a large ask is
    5,000 sq ft or more; "about that size" is up to a quarter over; units on one floor and whole floors
    count without the tick from 5,000; a printed floor size that is not carpet is shown as a near miss,
    never as a fit; a part-of-floor suggestion stays in results, marked, and is left out of alerts.
  - [x] a. Data: "restaurant" use, floor sizes, owner's answer (migration `0029`), publish copy
  - [x] b. Matching and wording, with tests
  - [x] c. Brochure reader for floors (not yet tried on a real brochure: paid)
  - [x] d. Admin floor table, brochure beside it
  - [x] e. "Ask for this space" on `/requirements`, assistant
  - [x] f. Backfill script, docs, checks (admin floor tab, `/requirements`, project page and the send
        itself tried in Chrome at 390 and 1440 on a throwaway database copy)
  - [ ] From the user: review. A native reader checks the Hindi and Gujarati.
  - [x] Reader tried on Regalia and Rajyash One (2026-12-30, US$0.19). Offices, shops and floor sizes matched
        the plan pages; it took Regalia's canteen and cafeteria for restaurants (the prompt now says to leave
        such amenities out; not re-run).
  - [x] Admin comparison fixed: most lines showed as "change by hand". Like floors are joined, and a copy
        cuts a grouped row.
  - [ ] Check before copying: brochure and GujRERA differ (Regalia 16, 19 and 25 to 29: units a floor;
        Rajyash One: GujRERA's floor numbers look one higher than the brochure's). A changed unit count drops
        that floor's carpet sizes.
  - [ ] Not tried: the assistant with its model (paid).
  - Known: whole floors that add up come before a part suggestion, so a building with many small offices
    answers "N whole floors come to X". The typed search reads "restaurant" as an amenity, not a use.
- [x] F2. Visitor analytics and lead tiers: our own, no outside service; after "Accept" only; no names or
      typed text in events; admin screen (visits, most viewed, where people stop); each lead gets a tier (Hot,
      Warm, Early) with its reasons, from fixed rules, in our admin only, never sent to the CRM; privacy, cookie and consent wording as new versions.
      Built 2026-12-30 (`feature/visitor-tiers`, migrations `0030`, `0031`). The user then asked for
      PropCompare's whole module ("it measures all that interaction clicks, median time") and said the tier
      comes from how much a lead interacted and how long they spent: ported to `lib/analytics` and admin
      "Analytics" (dashboard, visitors, each visitor's history, CSV); points in `lib/lead-tier.ts`.
      Not ported: compare, sign-in, ratings, budget bands, catalogue filters, print, live refresh, reset.
  - [x] Decided (user, 2026-12-30): a visit or quotation request alone stays Warm, never Hot by itself.
  - [ ] From the user: review, and confirm the tier points. A native reader checks the Hindi and Gujarati.
  - [ ] On the server: the 13-month removal runs in `privacy:retention`, whose crontab line is still to
        add (`docs/deployment.md`).
- [x] F3. News, rules and events, one page with three parts. A job in `data/jobs.ts` reads Google Alerts, PropShort,
      IFSCA and PIB; repeats are merged; what is not about GIFT City is dropped. When an item announces an event, AI
      drafts it from that page (name, dates, venue, link): dates only if printed, else no event. Events show as a
      month calendar and a list, with "Add to calendar", linked to the event's own site or else the news. Each item has
      its source and "as of" date. A changed date updates the event as a draft. No page per news item.
  - Being built on `feature/news-events` (2026-12-31). Parts: News (`/news`), Rules (`/news/rules`, IFSCA
    and PIB), Events (`/events`). A headline with a word the site never publishes is held, not shown.
  - [x] a. Data: `news_item`, events linked to their news (migration `0033`)
  - [x] b. Readers for the four sources, what is about GIFT City, repeats, with tests
  - [x] c. The hourly job; event drafts read from the page by AI (tried with the real model 2026-12-31)
  - [x] d. Public pages: news, rules, month calendar, links
  - [x] "why add to calendar btn? shouldnt they be added automatically? so if i select any day, it shows all
        the events of that day" (2026-12-31): button and calendar file removed; every day can be picked.
  - [x] "go ahead to create the drafts": DeepSeek V4.1 Flash on real articles, about US$0.001. In the local
        database: 2 news drafts and 2 event drafts (Vibrant Gujarat's GIFT City conference, 10 to 12 Jan
        2027, and its seminars, 11 and 12 Jan). Found and fixed: "seminars" was not noticed as an event.
  - [x] e. Admin "News": approve, dismiss, Google Alerts feed addresses, "Read now"
  - [x] f. Disclaimer, docs, checks, browser at 390 and 1440 (headless Chrome, on a database copy)
  - Read for real on 2026-12-31: IFSCA gave 46 entries (45 shown, one held for "GST"), PIB's 20 releases
    none about GIFT City, PropShort answered 404. Google Alerts not tried: no feed addresses yet.
  - [x] "keep pagination of 10, and if its from verified source, just make it live ... even for the
        circulars" and "keep a section to see which news came from where" (2026-12-31, `feature/news-review`,
        migration `0034`): official sites go live by themselves, tax words and all; newspapers still wait;
        tabs Waiting, On the site, All and Sources; ten a page, on the public lists too.
  - [x] The user's three Google Alerts feeds read locally: 23 new items. Fixed from it: a passing mention
        moved a listed event's dates, and one event was drafted twice.
  - [x] Alerts are without quotes ("gift city"), so they bring loosely matched items. "Headline must name
        it" (user, 2027-01-02): GIFT City, GIFT IFSC, IFSCA or IIBX; waiting ones that don't are dismissed at
        the next read. On the 23 local waiting items: 15 kept, 8 dropped.
  - [ ] From the user: review the drafts (local admin, "News"). Google Alerts feed addresses in the admin
        (steps in `docs/deployment.md`); PropShort deployed by its developer; on the server set
        `OPENROUTER_NEWS_MODEL`. A native reader checks the Hindi and Gujarati.
  - [x] IFSCA's and Google's reuse terms looked up (2027-01-02): neither settled, in `docs/legal-review.md`.
  - [x] PropShort's API is live (checked 2027-01-02, with our token): 16 stories, 30 Dec back to 14 Nov,
        all read by `readPropShort`, none held. 9 name GIFT City in the headline, 5 only in the summary, 2 in
        neither; all wait for approval.
- [x] F4. Articles: topics proposed from our own data, official updates and visitors' questions; AI drafts with
      sources; checks for repeats, unsourced figures and barred words; a person edits and publishes; no draft
      when there is nothing new to say; own, licensed or freely licensed photos with credit; English first.
  - "start with next phase for now" (2026-12-31). Built on `feature/articles` (from `feature/news-review`).
    Written only from official documents and our own GujRERA counts, never from newspapers.
  - [x] a. Data: `article` table (migration `0035`)
  - [x] b. Topics, source text (PDF too), AI draft, checks, with tests
  - [x] c. Admin: drafts, topics, edit, photo (Wikimedia Commons or upload), publish
  - [x] d. Public list and article pages (a fourth tab beside News), sitemap, disclaimer
  - [x] e. Job, docs, checks, browser at 390 and 1440 (database copy, sample article)
  - [x] "yeah try deepseek for it" (2026-12-31): DeepSeek V4.1 Flash wrote two drafts (Demat accounts,
        cyber caution) in the local database, facts matching their sources; one stretched who it matters
        to, so the instruction was tightened. It passed over a release with nothing in it.
  - [x] "yeah do that" (2026-12-31): automatic drafts only about living, working, building or leasing in
        GIFT City; finance notices can still be asked for.
  - [ ] From the user: review the drafts (the Demat and cyber ones are outside the new limit). On the
        server set `OPENROUTER_ARTICLE_MODEL`. A native reader checks the Hindi and Gujarati.
  - [x] "okay do that" (2026-12-31): can giftgujarat.in give more article subjects? No. Its `/updates` page
        reads from `api.giftgujarat.in/api/updates?updateTypes=NEWS|EVENTS` (public JSON, undocumented; no
        robots.txt or reuse terms found). NEWS: 681 newspaper links GIFT City picked, newest 30 Dec, added
        within days; only 2 with its own text. EVENTS: 55, all past, mostly added afterwards. No press
        releases. So: a good news source, no use for articles or the calendar.
  - [x] GIFT City's feed as a fifth news source (user, 2027-01-02: "its the official site of giftcity, so we
        have to keep it too"): newspaper links wait in the admin, official ones and coming events go live.
        No key, no documentation and no reuse terms found. Branch `feature/giftcity-news`.
  - [ ] From the user: review; or should its newspaper links go live by themselves?
  - [x] "make sure the data that we get from these apis is deduplicated, from the same source and among all the
        sources as well" (2027-01-02): headlines match on the words that tell stories apart, across all five
        sources; official documents only where the words are all but the same; repeats already waiting are put
        aside at the next read. On the 183 local items: 17 repeats found, all right. Differently worded
        coverage of one story can still get through. Same branch.
- [x] GIFT City's boundary on the blocks map, from the official 2011 master plan (2027-01-02: "yes do that
      too"). Gates not added. Same branch.
  - Visitors' questions are typed by a person: conversations are not stored, so none are collected.
- [x] F5. Newsletter by email (Brevo). "news and projects, but dont keep it on admin to press send, we need
      to automate that evaluation whether to send or not" (user, 2027-01-02; replaces "a person presses send").
      Built on `feature/newsletter`.
  - Rules assumed (tell the user): an issue at most every 14 days; it goes when there is a new article or
    newly listed building, or at least 3 new headlines and events; else it looks again the next day.
    Nothing older than 30 days, nothing twice. Sent 9 am to 7 pm India time, at most 100 a day (Brevo's
    daily limit is shared). Headlines stay as published; the rest is in the reader's language.
  - [x] a. Data: subscribers, issues, deliveries (migration `0036`), consent wording
  - [x] b. What goes in, whether to send, the email, with tests
  - [x] c. Job in `data/jobs.ts`
  - [x] d. `/newsletter` sign-up, confirm and stop page, links from News, Events, Articles, footer and menu
  - [x] e. Admin "Newsletter": subscribers, issues, what the next one holds and why it waits, pause
  - [x] f. Privacy export and retention, privacy page, disclaimer, docs, checks, browser at 390 and 1440
  - Built 2027-01-02. Checked: tests, database tests, browser at 390 and 1440 on a database copy (sign-up,
    confirm, admin screen, one issue printed by the job). Never sent through a real Brevo account.
  - [ ] From the user: review the rules above; set the Brevo keys on the server (nothing shows without them).
        A native reader checks the Hindi and Gujarati.
- [x] F6. Ads: slots managed in the admin (place, picture, caption, link, dates, "Sponsored" label, view and tap
      counts). Never on forms or a project page, never changes search order or "GCD Certified".
  - Places (user, 2027-01-02): News, events and articles; search results; guide pages. Not the Home page.
    No Google Ads script. Built on `feature/ads`.
  - [x] a. Data: ads and daily view and tap totals (migration `0037`); no personal data in counts
  - [x] b. Admin "Ads": picture, caption, link, places, dates, on or off, counts
  - [x] c. The banner and its three places; counting
  - [x] d. Disclaimer, privacy page, docs, checks, browser at 390 and 1440
  - Built 2027-01-02. Checked: tests, database tests, browser at 390 and 1440 on a database copy (banner
    added in the admin, seen on news, search, guide and events, counted, absent on a project page).
  - [ ] From the user: review. A native reader checks the Hindi and Gujarati.

**Rules in `CLAUDE.md` that change if approved:** no "Get price" form (F1), events apart from news (F3), ads out
of v1 (F6), what "Accept" covers (F2).

**PropShort API** (checked 2026-12-30): its document is `GIFT_CITY_PARTNER_API.md` (not committed: the repo is
public) and matches what F3 needs. The routes answer 404 on `api.propshort.com`, with the token too (`PROPSHORT_API_TOKEN`; its `/health` is up), so it is not
deployed there yet. English only, the last 90 days at first, no event dates or venue as fields.

**Needed from the user:** `PROPSHORT_API_SPEC.md` (not committed) to the PropShort developer; Google Alerts feed
addresses; the CRM developer to add the kinds `quotation` and `virtual_tour`; Brevo keys; an AI model for drafts (paid);
ask Regalia II's developer about its 100,000 sq ft floor.

### Remove the insights page (asked 2026-12-30; merged 2026-12-30)

"i dont see any point of the insights page here, so i think we should remove it". "yeah remove the insights
page".

- [x] 1. `/insights` and its links (header, footer, menu, sitemap) removed. The Saved and phone labels show
      from 1200px again; the tighter header spacing stays (the old spacing overran at 1200px).
- [x] 2. The IFSCA weekly job, typed report figures, shortlists, admin "Insights" screen, their tests, text
      lines and Disclaimer section removed.
- [x] 3. The due re-check list (calculator rates, published prices) is on the admin's Projects screen, shown
      only when something is due.
- [x] 4. The stored figures stay in `site_setting`, unread (there were no insights tables).
- [x] 5. Booking status, past sale rates and `/units` kept. `CLAUDE.md` and the docs updated.
- [x] 6. Typecheck, lint, tests, database tests, production build, browser at 390 and 1440 (header also at
      1024, 1200 and 1280).

### Large office and custom requirements (asked 2026-12-29; built, to review)

"create a seperate experience/page for the two demographic of clients, regular and for those who want large
office spaces or those who have custom requirements". "Mostly go with option 1 [own page, same site], but we
dont want to send the users to PIKORUA, they have to stay in this website. We need to handle all their
requirements". Audience: offices and custom. Outcome: "Matches only" (no new form). Branch
`feature/requirements`, on top of `ui/refresh`.

- [x] 1. Page `/requirements` in three languages, answered on the same page.
- [x] 2. A whole floor's units can answer a large space; handover condition can be asked for.
- [x] 3. Ways in: Home under the search, menu, footer, a search with no results; alert when nothing fits.
- [x] 4. After review (user): no residential option; the Home link moved into the photo, above the search.
      Moved again (user, 2026-12-29): centred under the search, see-through on desktop; it reads "Got specific office needs? Tell us".
      Also (user, 2026-12-29): the assistant is a floating chat on every public screen; cookie bar is full width.
- [x] 5. "premium luxury experience ... a Wow effect" (user): rebuilt as the turning gallery, picked from
      sketches (`.impeccable/`, product facts in `PRODUCT.md`): one question at a time, then spreads.
- [x] 6. After review (user): the dark "window" sketch instead of the turning gallery; headline "Space for
      your whole team"; header shows EN / HI / GU and the currency symbol, no icons.
- [x] 7. After review (user): questions given room and group names, headline on two lines, header dark over
      the dark section and light after it.
- [x] 8. "still does not look that premium" (user): the city photo deep in the wall, one grade over every
      picture, a fine mount around the window, and no grey box for a building without photos.
- [x] 9. "Take reference from the window-dark page" (user): the mock's scale and layout; the frame, wall
      photo and tint of 8 removed.
- [x] 10. "still something feels wrong ... text is too much on the image, the questions on the right feel wrong"
      (user): words one side, picture the other, nothing over it; an opening screen, then one question each.
- [ ] Gallery needs better pictures: several are renders or weak photos, some buildings have none. Licensed
      photos of real GIFT City buildings are still to be found (user agreed).
- [ ] From the user: review. A native reader checks the Hindi and Gujarati.
- [ ] Alert offer not seen working: it shows only when the alert keys are set.
- [x] Merged with `main` (updates, units, insights) on 2026-12-29.

### Fetch everything from GujRERA in the admin (asked 2026-12-29)

"have we found all the available data on rera that applies to the fields that we have in the admin panel ...
many fields have data available on rera but its still not fetched ... keep a button to manually fetch data
from rera ... an editable rera number field so i can put in rera number and fetch the details to autofill all
the available details whose fields are empty"

- [x] RERA tab: number box and "Fetch from GujRERA"; fills empty fields only; says what it filled.
- [x] Also read: plot, developer website, towers, covered parking. Imports use the same filling (branch
      `feature/rera-autofill`). Launch date is not filled: GujRERA has only the project start date (user:
      "i think launch date may not buseful if we put there project start date").
- [x] Links to the brochure, approved building plan and layout plan the developer filed (admin only).
- [x] Run on a copy of the local database: it would fill amenities on 17 projects, plot on 8, tower gaps
      on 3, developer website on 3, towers on 1.
- [ ] From the user: press it on each project on the live admin, then publish.
- [ ] Not from GujRERA, only from a brochure: specifications, highlights, bedrooms, floor height, air
      conditioning, power backup, green rating, most amenities, payment plan.

### GujRERA read on its quarterly cycle (asked 2026-12-29; built)

"the rera details of the whole project is updated together quarterly ... keeping different refresh
timelines for different data is not meaningful so confirm it and then update the data refresh timings
accordingly ... with some slack time after the 3 months period from last update, and even if no new data
found after refresh while under construction, then keep trying timely until it does"

Confirmed (read from GujRERA, 2026-12-29): one quarterly return carries units and progress, for calendar
quarters, due on the 7th of the next month. Of 131 returns for quarters ending 2025-01 to 2026-09, 126
were in within 7 days, 128 within 10, one took over a month.

- [x] One schedule per registration (`lib/rera/filing-schedule`): first look 10 days after the quarter
      ends; every 2 days until the return is in (weekly after 60 days); one more look 20 days after it was
      filed, for corrections; after the developer's final return, once a quarter.
- [x] One job for units and construction progress, in place of the daily and weekly ones (migration
      `0026`; all 30 registrations read once on 2026-12-29, next on 5 and 10 January 2027).
- [x] "if wtcs have stopped filing then why try them weekly": nothing filed for over a year is read once a
      quarter. "when some new property comes in": picked up by itself, read daily until its first return
      (which is not a failure).
- [x] "remove that criteria, i dont think it makes any sense": "GCD Certified" no longer asks for RERA to
      have been read in the last 90 days (branch `fix/certified-without-rera-age`).
- [ ] The completion date and RERA "as of" read at import are still on no timer (nothing lapses by it now).

### Investor insights and unit inventory (asked 2026-12-28 and 29; approved, phases 1 and 2 built)

**The user's words**

- "go and try the rera api to fetch unit wise booking data ... if you can find the prices of that unit sold,
  and try to find price trends fromm it for the same property across times"
- "we can also use that units sold/unsold status to manage the status of the inventory of the property, and
  mention as of date stated in rera, and update it quarterly or whenever rera updates it officially"
- "we want to have a intelligence side kinda page where we can suggest properties for investors based on the
  annual reports from knightfrank or jll or similar firms or even IFSCA, and the price trends that we can find
  for available properties from official rera's pricing, but will have to structure it properly and plan
  throughout and think through before implementation"
- "add disclaimers at places saying all this is not an investment advice ... wherever applicable and
  especially in disclaimers page"
- "we need to have inventory for the properties available in rera ... and haee filters over inventory,
  structure them in a visually appealing manner and easy and intuitive for user"
- "try to use impeccable for this inventory design thing"
- "make it such that the price trends, the report figures, etc stay automatically updated time to time just
  like we update the rera values quarterly for each property" (they were not: booked counts were read once at
  import, and the construction check's crontab line was never installed)
- "okay go on, and just make sure we make some mechanism to keep the data updated by reading it time to time"

**GujRERA** (read 2026-12-28 and 29; no name, phone or unit price saved)

- About 12,600 units in 30 registrations, about 4,100 not booked. Each unit has block, number, use, carpet
  area and booked or not. No floor field (read from the number; some projects need their own rule, a few are
  unclear), no bedrooms, no facing, no asking price.
- Booked units carry an agreement value and often its year: developer's sales only, enough for a yearly
  middle rate per project.
- Units not booked also carry a value: the developer's filed estimate of sales proceeds (certificate B). It
  is not an asking price: in Siban it is well below recent sales, in Prana and Centrica well above.
- Completed projects stop filing, so their date gets old. "Not booked" is not "for sale"; resales never show.

**Market reports** (searched 2026-12-29)

- No report from Knight Frank, JLL, CBRE or Colliers on GIFT City alone was found, and none with prices
  per project. So reports can give context, not pick properties.
- IFSCA's site (as on Sep 2026): 1,350 registrations, banking assets over USD 196 bn, fund commitments over
  USD 48 bn. Its bulletin and annual report were not opened. No reuse terms found.
- Knight Frank H1 2026: over 25,000 professionals in GIFT City; Ahmedabad figures otherwise. Its terms bar
  reproducing the report "wholly or in part": quote a few figures with credit and link, or ask permission.

**Plan** (stop after each phase)

- [x] 0. Decisions, and the `CLAUDE.md` rules they change.
- [x] 1. Unit data, updating by itself: the `jobs` service reads GujRERA daily and applies a new filing
      without anyone (a doubtful one is held, admin "GujRERA units"); units with wing, floor and booked or
      not; booking counts per filing date; past sale rates and filed estimates as group figures. The weekly
      construction check runs there too. First read: 30 registrations, 12,638 units, 4,106 not booked.
- [x] 2. Inventory: `/units` across projects (size, floor, project, developer, block, stage, completion
      year, booked or not), a "Booking status" section on each project, and the floor-by-floor view behind
      the code. Old filings are marked and left out of totals. The admin marks a job "Overdue".
- [x] 3. Insights page: built 2026-12-29, removed 2026-12-30.
- [x] 4. Disclaimers: built 2026-12-29, to review. A fuller Disclaimer page in three languages; a line on
      insights, inventory, assistant answers, calculators, the alert page, alert and update emails and the
      footer. Privacy pages unchanged (nothing new is collected). Price history gets its line with 5.
  - [ ] From the user: review; add the "Not investment advice." footer to the WhatsApp templates
        (`docs/deployment.md`, "Alerts"). A native reader checks the wording.
- [x] 5. Past sale rates and filed estimates on each project page, per use (never per unit): built
      2026-12-29, to review. "make sure the data is accurate as per the dates from the source" (user):
      all 30 registrations' filing dates matched GujRERA's list and their unit forms were 0 to 6 days before
      it; each rate now carries its own filing date; a form dated apart from its return is held; "Other"
      units are left out.
  - [ ] From the user: review on the project page. Past rates in AED or US$ are converted at today's rate
        (the page says so): or should they stay in rupees?
  - [ ] Live, Regalia II still counts "Other" units (offices: 42 for 2026 and 289 in the estimate, should
        be 41 and 283; rates unchanged) until its next filing, or on the server:
        `bun run inventory:check --accept "Regalia II"`.

Phase 3, the insights page, was built and merged on 2026-12-29 and removed on 2026-12-30 (above).

**Decided** (user, 2026-12-29)

- Public site shows both past sale rates and filed estimates (advised against showing estimates: may read
  as a price, developers may object). Changes these `CLAUDE.md` rules on approval: GujRERA's prices never
  copied or credited, price-trend charts out of v1.
- Booking counts open to all; the unit-by-unit view after the one-time code.
- Suggestions by clear rules only. Audience: all (NRI, local investor, office occupier).

**Inventory design brief** (Impeccable, to approve)

- Job: from about 12,600 units to the few that fit, then a person. Existing look; a working screen, calm.
- Order: filters, then projects with how many units match and a booked share bar, then one project's
  building drawn floor by floor. Matching units stand out, the rest stay faint.
- Phone: filters in a sheet with chips above; one block at a time; a floor is a row that opens.
- Never colour alone: booked is filled, not booked is outlined, with words in the key and a list view.
- States: code not given; floor not known (grouped by size instead); old filing (date up front); nothing
  matches (closest sizes); no GujRERA registration (say so, offer an advisor).

**Before launch**

- [ ] PIKORUA's GujRERA agent registration number on the site.
- [ ] Publish the drafts: inventory shows published projects only.
- [ ] From the user: spot-check a few floors against the buildings or brochures. Floors and towers are
      read from unit numbers (GujRERA sends neither); Sobha numbers them differently and is read so.
- [ ] A native reader checks the units pages' Hindi and Gujarati.
- [ ] After the merge: check on the server that the `jobs` service is up, and remove any `updates:check`
      crontab line. It has not run on the server yet.

### Search examples, saved searches and project updates (asked 2026-12-28; built 2026-12-28, to review)

**The user's words**

- "in the searchbar give an example placeholder showing how we can search in natural language with
  requirements like 5000sqft office near gift city club or similar thing for residential"
- "what all data can we get from rera related to the construction progress and timeline?"
- "customers can setturn on reminders for property updates for specific properties, so they can get a
  whatsapp/mail when there is some construction update from rera or something like that, we have to think what
  type of updates should we provide and if media available for that then we have to find/get it like
  construction progress photo from rera and send that too along with it ... also they can set reminders for
  rent/lease"
- "saved searches (search history for few recent searches)"
- "confirm by code if we have implemented that requirements alert, so when customer's requirement related new
  property is listed on the portal so they can know it"
- "plan thoroughly before implementing and then start implementaittion in a way that it adds meaning"

**What GujRERA publishes** (checked 2026-12-28 on Regalia, Dream Heights, Elysia, Skyview): per block, the
percentage done overall and for each stage (excavation, plinth, podium, stilt, slabs, internal, external,
terrace, lifts and more); progress of common facilities; the declared completion date; a quarter-by-quarter
progress history; and site photos the developer uploaded with the latest filing. Photos of earlier quarters
were not found. Some photo slots hold PDFs or repeat one picture.

**Updates a follower can get**

| Update                                        | Comes from                      | Choice on the form |
| --------------------------------------------- | ------------------------------- | ------------------ |
| Construction progress, with site photos       | GujRERA's quarterly filing      | Construction       |
| Completion date moved; building ready         | GujRERA, or a published change  | Construction       |
| Price listed or changed                       | A published change in the admin | Price              |
| Offered for rent or lease, or amount changed  | A published change in the admin | Rent or lease      |
| A note from PIKORUA (developer announcements) | Written in the admin            | All followers      |

**Rules for it:** nothing is shown or sent until a person publishes the update; photos are our own copies,
credited to GujRERA with their date; "reminders for rent/lease" is read as "tell me when this property is
offered for rent or lease, or the amount changes" (assumed).

- [x] A. Example search in every search box, by side, in three languages; a test that each example is read
      correctly.
- [x] B. Recent searches: every search (typed or picked) kept on the device; on Home, Search and Saved; run
      again, set an alert from it, remove, clear.
- [x] C. Requirement alerts proved end to end by a database test; fix the travel-time bug.
- [x] D. GujRERA progress: read, store, draft an update when something changed; admin review screen
      (publish, dismiss, pick photos, write a note); "Construction updates" on the project page.
- [x] E. "Get updates" on a project: WhatsApp or email, choose topics, own consent wording, confirm and stop
      page, STOP on WhatsApp, the daily job sends, privacy export, withdrawal and retention.
- [x] F. Price, rent and lease changes drafted as updates when a project is published.
- [x] G. Docs (schema, deployment, env), privacy pages, checks, browser at 390 and 1440.
- [ ] From the user: WhatsApp templates `gcd_follow_set`, `gcd_project_update`,
      `gcd_project_update_photo` approved; the keys for WhatsApp and Brevo (nothing is offered on the
      live site without them).
- [ ] On the server: the daily `alerts:send` crontab line (the construction check now runs in `jobs`).
- [ ] From the user: may developers' GujRERA site photos be shown and sent? Each is approved before it goes.
- [ ] A native reader checks the new Hindi and Gujarati.
- [ ] Never sent through a real Meta or Brevo account: try one update of each after the keys are in.

### UI redesign (asked 2026-12-26)

"WE GOTTA UNSLOP THE SHIT OUT OF THE UI". Picked (2026-12-26): the new mockup
(`design/overhaul/home.html`, `project.html`) for the whole site, and listings layout 1, photo gallery
(`design/listing-options/1-gallery.html`). Branch `ui/refresh`. Stop after each phase.

- [x] 1. Colours (cobalt, indigo, marigold), Anek font, corners, logo, header with one language and
      price menu, short footer and advisor strip, smaller cookie banner. Affects every screen.
      The admin takes the new colours and font too.
- [x] 2. Home: dark city map with pins, search beside it, photo grid, every building by zone,
      developers as names. Keep the events strip and "Help me choose". Changed 2026-12-27 (user disliked
      the hero and Anek): search in one bar over four upright photos; the map sits beside the list.
- [x] 3. Listings as a photo gallery; one new project card everywhere.
- [x] 4. Project page as in `project.html`.
- [x] 5. Search, blocks, saved, menu, developers, guide, sheets; then `CLAUDE.md` rules that the new
      design replaces (teal, footer columns, card contents).

- [x] 6. `main` merged in (2026-12-28) and its new screens redesigned: calculators, guide index and topics,
      price links and CRM advisor on the project page, changing a visit. The admin's new screens (Names,
      Calculator rates, Charges, Languages) take the colours and font only; not looked at.

Kept from the rules although the mockups differ: distance to the nearest landmark (not always the
metro), every legal link in the footer, the OpenStreetMap credit.

### A fuller GIFT City guide (asked 2026-12-28; approved 2026-12-28, built, to review)

"change the guide to include all this info too ... and increase the content in each of them, not a single
paragraph"

Decided: a page per topic; all three languages; tax explainers hidden on the live site until reviewed.

- [x] 101 to 115, and the old topics made longer: 27 pages in `lib/config/guide/`, listed at `/guide`.
- [ ] A native reader checks the Hindi and Gujarati.
- [ ] Re-read before launch: MCA pages refused automated reading, so the SPICe+ points rest on a 2020 press
      release and the LLP ones on a search excerpt of MCA's FiLLiP kit; the RBI property FAQ is dated April
      2023; the city's booklet June 2022.
- [ ] The assistant now reads the longer guide (about 39,000 characters): try a few questions and watch
      the cost per answer.

### CRM phase 2 (asked 2026-12-26: "i updated the @GIFT_LISTINGS_API_CRM.md with the new phase 2 apis, so integrate those")

- [x] 1. A visitor changes or cancels a visit from "My enquiries" (`PATCH /site-visits`).
- [x] 2. Call and WhatsApp taps are reported, with no personal data (`POST /events/contact-click`).
- [x] 3. Visit times come from the CRM (`GET /visit-slots`), our own hours when it has none.
- [x] 4. The project page's advisor comes from the CRM (`GET /advisors`), `lib/config/site.ts` otherwise.
- [ ] Try all four against the real sandbox (needs its key). Tested with a stand-in only.
- [x] Merged to `main` on 2026-12-28.

Health was already built. Lead search is not used: our database holds every submission and its status.

### Calculators (asked 2026-12-26; "figure out how many ... and then start making them, quick")

"we can provide all the kinds of calculator required for these kinda journeys ... even the whole price sheet
calculator with all kinds of taxes like PLC and all that, but we need to find accurate data and make it
editable in admin panel, so that if a customer enters their base price per sqft and size, they can get the
final price of the property with mentioned taxes which are going to be fixed in all propperties and mention
clear inclusions and whats counted and whats not with exact figures"

- [x] 1. Price sheet: base rate x size, developer charges, GST, stamp duty, registration; counted and not.
- [x] 2. Taxes on buying. 3. Home loan EMI. 4. Loan prepayment. 5. What can I afford.
- [x] 6. Buy or rent. 7. Rent or lease cost. 8. Rental return. 9. Payment schedule. 10. Area converter.
- [x] 11. Government rates, with source and date, editable in the admin.
- [x] 12. A project's own charges in the admin, filling the price sheet from its page.
- [x] "instead of everything as text fields, we can put different input controls whichever applicable as
      per the field": side-by-side choices, switches, sliders with a number box, minus and plus for months.
- [ ] Enter each project's basic rate and charges, then publish.
- [ ] A native reader checks the calculators' Hindi and Gujarati.

Rates were read on 2026-12-26: duty and registration from a Gujarat State Law Commission report of 2021 (not
the Act); GST from the CBIC FAQ of May 2019 (the October 2026 Council release names no real-estate change);
lending limits from an RBI circular of 2015 (the 2025 directions could not be opened); TDS and rent GST from
official pages as a web search quoted them. Built on branch `feature/calculators`, on top of
`feature/crm-phase2`; merged to `main` on 2026-12-28.

Left out: capital gains and home loan tax savings (depend on the person's tax position), balance transfer
(a lender's product).

### CI/CD to the VPS (asked 2026-12-25)

"the image has to be built on github" (the VPS cannot afford the build). Branch `deploy/dynamic-rendering`.

- [x] 1. App changes: render pages per request, so the build needs no database.
- [x] 2. Test locally, with and without Docker Compose (2026-12-25; admin publish checked by the user).
      The image keeps all dependencies (about 2.3 GB) so `bun run` scripts work on the server (user).
- [x] 3. Workflow files: checks, image to GitHub's registry, deploy over SSH (backup, pull, migrate,
      restart, health check, back to the old image). Written and rehearsed locally; not yet run on GitHub.
- [x] 4. Deployed: live at giftcitydekho.com, and each merge to `main` deploys.

### New features (asked 2026-12-26; approved 2026-12-26, N1 being built)

**Decided** (user, 2026-12-26): this phase order, N1 first; WhatsApp through Meta directly; web app
skipped for now; price sheet view-only too; `next-intl` and Hindi and Gujarati fonts allowed; no logo
exists, make the stamps and an icon that look like stamps.

**The user's words**

- "Alerts of new similar properties: ... let user set alerts of their requirements ... a popup to get user
  requirements after user spends some time on our website, they can search by requirements and those
  requirements changes the filters and nudges the user to set an alert, on email and whatsapp both, for
  email, we can use brevo, and for whatsapp we will do something, bcz we need to do it for otps too"
- "Gift city knowledge base kinda page so that user can read and understand all the terminologies, rules etc
  - ai bot to understand it and ask questions, and we can use some cheap chinese model from openrouter in
    that chatbot for it and recommend properties"
- "Smart property matching: some vague inputs from user in the search box should match the properties
  according to its features"
- "Multi lingual support: add hindi and gujarati support, not literal translation of everything but just
  transcribe the names and translate smartly what should be translated"
- "Verified badge (some stamp like verified badge to show that we use rera verified data, and we can also add
  some GCD (giftcitydekho) certified properties and some criterias to keep properties in it)"
- "Add "as of" in relevant places, like prices, details from rera or brochure or anything like that"
- "Brochure open in tab and auth required to view it, not downloadable so dont show it in a pdf viewer"
- "Source mention per property (... a small trust icon ... on hover its tooltip should show that the details
  are from rera, official brochure and developer website and prices are also taken from them, write all this
  in some good words)"
- "Gift city events and conferences: ... a section to show the upcoming and ongoing events or conferences in
  gift city, need to find sources for it"
- "Web app"

**Shared idea:** one "requirement" (buy, rent or lease; type; BHK; budget; area; stage; place; amenities)
and one matcher. The popup, the search box, the filters, alerts and the assistant all use it.

**N1. Dates, sources, stamps, brochure, events** (built 2026-12-26, to review)

- [x] "As of" beside price, sizes, RERA details, brochure, construction progress, payment plan,
      distances, exchange rate and events. Only recorded dates show.
- [x] Source mark on the project page (hover or tap). Sources are recorded as data comes in; the admin's
      Sources tab corrects them. A saved price is credited to PIKORUA Realty and dated that day.
- [x] "RERA registered" stamp, and "GCD Certified", worked out from the listing with no manual ticks
      (user, 2026-12-26: "dont keep any criteria for the admin to check"): carpet area on every unit type; floor plans; developer's brochure; 3 or more pictures;
      price on every unit type, dated within 90 days; on the map with zone confirmed; completion date not
      missed. Public page `/certified`.
- [x] Brochure and price sheet: new tab, number and code, pictures of the pages only.
- [x] Events: admin screen, `/events`, a strip on Home; links show only while there is something listed.
- [x] A stamp-like logo and favicon.
- [ ] From the user: confirm the seven criteria (the RERA one was removed on 2026-12-29). No project can be certified until prices are entered.
- [x] Events are no longer typed in: they come from the news (F3).

**N2. Hindi and Gujarati** (before the big new screens, so they are built translated)

- [x] `/hi` and `/gu` addresses beside English, a language switch, choice remembered, search engine links
      (built 2026-12-26).
- [x] Screen text translated naturally; common terms kept (BHK, RERA, SEZ). Lac and Cr as लाख, करोड़ /
      લાખ, કરોડ. Lines live in `i18n/lines.ts`; a test fails on a line with no translation. Legal policy
      bodies stay English until a lawyer has settled them.
- [x] Project, developer and place names in Hindi and Gujarati (built 2026-12-26): admin "Names" screen for
      project and developer names; places on each project's "Languages" tab.
- [x] Project text (overview, highlights, specifications, FAQs, amenities): AI drafts, a person saves, goes
      live with publish. Missing translation shows English. Admin and brochures stay as they are.
- [ ] Nothing is translated yet: draft, check and publish in the admin. Needs `OPENROUTER_TRANSLATE_MODEL`
      (tested with a stand-in only; no model has been tried for quality).
- [x] `next-intl` and Noto Sans Devanagari and Gujarati added.
- [ ] A native reader checks `i18n/lines.ts`.

**N3. Smart search and matching** (built 2026-12-26, to review)

- [x] Search box understands sentences in English, Hindi, Gujarati and Hindi/Gujarati in English letters
      ("3 bhk near metro under 1.5 cr with pool"). Fixed rules first; the cheap AI model only when they
      fail, and it returns filters only. What was understood shows as removable chips.
- [x] Ranked matches with the reason; if none, the closest and what differs. "Price on request" stays in
      results, marked.
- [x] Requirement popup: a small card after 60 seconds or 3 projects viewed, never over the cookie banner
      or a form, not again for 30 days; also a "Help me choose" button. Three short steps, then filtered
      listings.
- [x] "give an option to edit the search query on that page, whether if results found or not, so keep that
      search bar on top" (user, 2026-12-26).
- [x] "Get alerts for these" at the end of the popup (built 2027-01-02).
- [ ] From the user: a model name in `OPENROUTER_SEARCH_MODEL` switches the fallback on. It has only been
      tested against a stand-in, never a real model (a few paid calls, under ₹1).
- [ ] From the user: confirm the popup timing. A native reader checks the Hindi and Gujarati search words
      (`lib/match/parse.ts`) with the screen lines.
- [ ] Matching has little to work on: no unit type has a price, and 16 of 206 say how many bedrooms.

**N4. Alerts** (built 2026-12-26, to review)

- [x] Email (Brevo) and WhatsApp. Email confirmed by a link, number by a code. Its own consent wording in
      three languages, unticked; stop link in every email and "STOP" on WhatsApp.
- [x] Sent when a newly published project or published change matches; at most one message a day; never the
      same project twice. One alert per number and one per address: a new one replaces it.
- [x] Admin screen of alerts; daily job (`bun run alerts:send`); privacy export, withdrawal, retention.
- [x] WhatsApp through Meta's Cloud API: templates `gcd_alert_set`, `gcd_alert_match`, `gcd_alert_matches`
      (bodies given to the user in chat; values and order in `docs/deployment.md`), plus
      `gcd_verification_code` for codes (authentication, copy code, 5 minutes).
- [ ] Never sent through a real Meta or Brevo account: tested with printed messages. Try one of each after
      the keys are in.
- [ ] Brevo free: a daily limit (300 when checked earlier, not re-confirmed); the job stops at 250 emails.
- [ ] A native reader checks the alert wording.

**N5. Knowledge base and assistant** (built 2026-12-26, to review)

- [x] Guide pages (`/guide`): terms and rules, each with source and "as of", three languages
      (`lib/config/guide.ts`).
- [x] Assistant (`/guide/ask`): answers only from the guide and published listings, shows where an answer
      came from, recommends with project cards through the same matcher, hands over to an advisor.
- [x] Limits: the site's wording bans (an answer that breaks one is withheld, as are invented money figures,
      numbers and links); phone numbers and emails removed; providers that keep or train on data refused;
      limit per visitor and a daily spend cap (in memory: a restart resets it); chats not stored.
- [x] Model picked by testing on the same questions in three languages (2026-12-26, sample listings,
      $0.007): DeepSeek V4.1 Flash, about ₹0.03 an answer; GLM 5.3 Flash also worked, slower; Qwen 3.7 Flash
      has no provider that keeps no data. Two fixes followed (refusals naming a barred word, prices per unit
      type), not yet re-run against the real model.
- [ ] The search fallback (`OPENROUTER_SEARCH_MODEL`) has not been tried with a real model.
- [ ] A native reader checks the guide's Hindi and Gujarati; re-read its sources before launch.

**N6. Web app:** skipped for now (user, 2026-12-26).

**With each phase:** privacy and cookie pages updated (email, alerts, Brevo, AI provider), schema doc and
migration, checks, browser at 390 and 1440, then stop for review. On approval, `CLAUDE.md` changes: AI
assistant, verified and certified stamps and installing are no longer ruled out.

**Start now, they take time (user):** a domain; a Meta business account, verification and a number for
sending; a Brevo account; an OpenRouter key; prices and publishing the drafts (per this list only 2 projects
are published and prices are not filled in, so budget matching and alerts have little to work on).

**Still to confirm:** popup timing.

### Published projects keep their live version while edited (asked 2026-12-25)

"whenever some changes are made to the published project, its current version should stay live until its
current draft is published, just like propcompare, so do that, and add photos to dream heights and regalia"

- [x] 1. Publishing keeps a copy (`project_live`); the site shows the copy, the admin edits the draft.
- [x] 2. The admin says when changes are waiting and which parts changed, with "Publish changes".
- [x] 3. A removed file stays until the change that removes it is published.
- [x] 4. Pictures from their brochures for Dream Heights and Regalia, added as changes: the user publishes
      them. Regalia's floors 16, 19 and 25-29 have no plan (the drawing shows fewer offices than GujRERA).

### Details, brochures and pictures for the drafts without them (asked 2026-12-25)

"for the properties which we dont have brochures for, try finding current and accurate details from its
website ... if available, then download it and then use them, otherwise try to find its website for details and
photos and make sure you are scraping correct info ... spawn agents to do this in background"

- [x] 1. Four agents, one per group of developers, on the 23 drafts without a brochure, and Prana (Vida too,
      whose brochure pictures were badly blurred).
- [x] 2. Checked and added to the drafts; each project's review screen lists the sources and doubts.
- [ ] Ask for the brochures behind a form: Shilp (Centrica, North Sky, Twin Towers), Savvy (Marina,
      Pragya-2), Sangath (Accolade), Nila (Prana), Venus.
- [ ] From the user: may Hiranandani's 676 px lobby photos and GIFT Two's 765 px one be used (below the
      800 px rule)?
- [ ] Check before publishing: Curv's zone (developer says SEZ, GIFT City DTA); Marina's promoter (RERA
      certificate names Savvy ATS Realty LLP); Janaadhar's RERA number; Prana's areas (three sets); Pragya-1
      marked under construction but the tower is built; Oryx's developer is not confirmed; Prestige is now
      sold as "Fintech One".

### Better admin tables, amenity icons and fuller drafts (asked 2026-12-25; built, to review)

- [x] 1. "what a pathetic ui for these unit types, improve it /astryx:astryx , same for towers, and file uploads
      elements are also misaligned": unit types, towers, questions and files are tables with a dialog to add or
      change and a confirmation to remove.
- [x] 2. "keep a catalog of generic icons which may apply to possible amenities ... with tags": `lib/amenity-icons.ts`;
      none of the 354 names now on projects falls on the general icon.
- [x] 3. "add some faqs for all the properties using websearch which are common for them, add 3 for each":
      126 in the database, the 2 published projects included.
- [x] 4. "extract images of the properties or crop them from pdf pages of the available brochures and put them
      with proper tags in the property drafts": 109 photos, 95 floor plans, 11 site plans in 18 drafts.
      "make sure you put the right photos in right place, right property": checked from the stored records.
- [x] 5. "what other sections can you fill like nearby places": airport, railway station, hospital, university
      and Infocity (by car) on the 31 mapped projects; developer "about" for 30 of 36; facts from developer and
      city websites on 18 drafts without a brochure; towers only where the names could be trusted.
- [x] 6. "shouldnt the files section and photo gallery be different? ... photos should be sectioned right? plans,
      interior, exterior", "use /astryx:astryx for the designs": a Photos tab with the public gallery's sections,
      filters and a large view; Files keeps documents. Fixed: the pictures loaded earlier carried labels the
      public gallery did not know, so all sat under "More photos".
- [ ] From the user: may bedrooms be filled where the brochure's sizes only roughly match GujRERA's (Vida by
      order, Reva by ratio, Prana, Presente penthouses)? Left empty until then.
- [ ] Get each developer's permission before publishing their brochure pictures. FlexOne's brochure says
      "Private and confidential. Not for distribution".
- [ ] Do not publish WTC without checking: GIFT City cancelled WTC Noida's development agreement in June 2025
      (https://deshgujarat.com/2025/06/20/gift-city-scraps-wtc-development-agreement-investors-left-in-limbo/).

### Country codes and currency (asked 2026-12-25)

"in the contact information form, give option for country codes and show the currency in USD/INR/AED
according to country, AED and INR are for specific countries and USD for all the others, and give option to
switch between them through currency dropdown and convert the currency using realtime conversion rates"

Decided 2026-12-25: free daily rates (ExchangeRate-API, credit link shown; true live rates are paid); before a
choice the currency is guessed from the device's time zone (India ₹, UAE AED, else USD). Keep using Astryx.

- [x] C1. Country code on every phone box; numbers checked and stored with their country.
- [x] C2. Prices, rent, lease and rates shown in ₹, AED or US$ with a currency dropdown; ₹ stays the price.
- [ ] Send a test code to a foreign number once WhatsApp is set up.

### Privacy: DPDP and GDPR (asked 2026-12-24; approved 2026-12-25 with the recommended choices)

"see what things we need to make our GiftCityDekho platform gdpr and dpdp compliant, include everything like
cookie policy, consent policy, banners, everything also consents at each step where we take data from user"

**The law** (checked 2026-12-24)

- DPDP Act 2023 (MeitY copy) and Rules 2025 (G.S.R. 846(E), read from dpdpa.com's copy of the Gazette):
  notice, consent, security, retention and rights apply 18 months after publication, about 13 May 2027.
  News reports say a cut to 12 months was proposed and not notified. Build it before launch anyway.
- No small-business exemption seen. Penalties up to ₹250 crore (security), ₹200 crore (breach notice,
  children), ₹50 crore (anything else).
- Rule 8(3): keep personal data and processing logs at least one year, even after a delete request. So
  "delete" means stop using and contacting at once, erase when the year is up.
- Act s.7(a) lets a broker use what a person volunteers to answer them; marketing beyond that needs consent.
- GDPR (not re-checked against the text): likely does not apply today, since only +91 numbers are accepted
  and nothing targets the EU or UK. It would if we market to NRIs there, and then an EU representative and a
  UK one are needed.
- Also (not re-checked): TRAI rules for sales calls and messages (DLT, 140 numbers, DND), CERT-In breach
  report within 6 hours, Meta's WhatsApp opt-in rules.

**What we hold today** (from the code)

- Database: name, phone, email field (not asked), visit time and unit, campaign tags, landing page,
  referrer, consent record with browser string, one-time code log (2 days), admin sign-ins with IP.
- Visitor's device (no visitor cookies): saved, recent projects and searches, area unit, verified number
  (1 year), name and consent; campaign tags and referrer (30 days).
- Sent outside: OpenStreetMap tiles (IP, from the browser), Photon and the routers (typed place, from our
  server), WhatsApp or 2Factor (number, code), later the CRM. Hosting and backups.
- Gaps: privacy page is a placeholder; no form links to it; one tick bundles contact with all projects and
  is required to download; "My enquiries" takes a number with no notice; a different number on the download
  sheet is not asked to tick; consent time and version are taken from the browser; no way to withdraw, see
  or delete; no retention, access log, backups, security headers or breach steps.

Built 2026-12-25, to review:

- [x] P1. Short notice and two ticks (contact required, offers optional) on download and visit, in
      English, Hindi and Gujarati; returning visitors see "You agreed on" with Change; server-stamped,
      old wording refused, each purpose and language recorded.
- [x] P2. Banner with Accept, Reject, Choose; "Cookie settings" in footer and menu; "Clear data on this
      device". Campaign tags stored and sent only after Accept.
- [x] P3. Privacy, cookie, consent and terms pages (drafts).
- [x] P4. "Your data" page (see, correct, download, delete, withdraw, nominee, complaint); admin
      "Privacy" with due dates, export, stop contacting, erase after a year; do not contact on enquiries.
- [x] P5. `bun run privacy:retention`, access record, security headers with a content policy,
      `docs/privacy-operations.md` (processors, breach steps, call and message wording, staff notice).
- [ ] Waiting on others: contacts and legal name (`lib/config/privacy.ts`), a native
      reader for Hindi and Gujarati, processor contracts, the retention cron and encrypted backups on the
      server.

**Decided** (user, 2026-12-25): two ticks; campaign tracking stays behind a banner; enquiries erased 2 years
after last contact; built to the stricter of DPDP and GDPR, EU or UK representatives only if marketed there.

**Still from you:** PIKORUA's legal name and address, privacy email, contact person, where hosting and backups are,
whether NRIs in the EU or UK will be targeted.

### Admin screens (asked 2026-12-25: "start with the remaining work of admin panel"; built, to review)

"Editing FAQs, payment plans, towers and nearby places. Choosing which projects are featured on the Home
page." Astryx UI, no schema change.

- [x] A1. FAQs tab: add, edit, remove, order.
- [x] A2. Towers tab: name, floors, units, available (behind the code), status, progress, expected date, order.
- [x] A3. Payment tab: name, type, "as of" date, source, notes; step rows that must add up to 100%.
- [x] B1. Nearby tab: places found by name, measured by car (user, 2026-12-25); metro and landmark shown only.
- [x] B2. "Home page" screen: Residential and Commercial featured lists, drag to reorder; no dates (user,
      2026-12-25). Empty list: the banner shows published projects.
- [x] FAQ answers and plan wording refuse freehold, stamp duty, GST, yield, appreciation (user, 2026-12-25),
      `lib/rules/wording`.

### Get the 39 listings in (asked 2026-12-24; plan waiting for "go")

"all the data which we can find about them, lets get all that verified data in and make it listable"

- [x] 1. The 30 from GujRERA: all in (ELYSIA block 46, TWIN TOWERS EAST block 15).
- [x] 2. GIFT City import (`bun run gift:import`): 9 office drafts, the official zone mark for them and
      for Pragya, XChange and Rajyash. Their sizes are "Area" (the city does not say carpet). Those three
      keep GujRERA's carpet sizes and booked counts, not the city's.
- [x] 3. Facts from developers' own websites, each with its source (2026-12-25; not found for Venus, Oryx,
      Prestige and Scintilla).
- [x] 4. Descriptions for all, put together from each record (`bun run drafts:describe`, new imports too).
- [ ] 5. From the user: sale or lease per building, permission for photos.
- [ ] 6. Map position for LIC, Prestige Fintech Tower, FlexOne, Savvy Pragya-2 and the IFSCA building
      (not on OpenStreetMap by name), so they have no metro distance.

### Real data, landmarks and a friendlier admin (asked 2026-12-24)

- [x] 1. Brochures: 9 buildings on file in `brochures/` (developers' own sites and the city's site, no
      portals). List and marks in `brochures/property-list.md`; the admin shows each one's state. They are
      read, not attached for download: developers' files carry phones and emails.
- [x] 2. Cards and the price panel name the nearest well-known place, by road on OpenStreetMap: GIFT One
      Tower, World Trade Center or the metro station (`lib/config/gift-city`).
- [x] 3. Sample projects, developers, prices and popular searches are out of the database. The sample
      files now serve the tests only; a live site without a database refuses to start.
- [x] 4. Admin: counts that filter, progress and missing items per project, a checklist on each project,
      a banner for a brochure waiting to be reviewed. Checked in a browser on a copy of the database.
- [x] 5. Regalia: all its plans are marked SBA only; the carpet figures on the site are GujRERA's.
- [x] 6. "What is left": the list below.

### What is left (asked 2026-12-24: "list all these remaining things in the tasklists")

**A. The user's work on the listings**

- [x] Brochures read by Claude Code agents, not OpenRouter, and copied into the 18 drafts that have one
      (2026-12-25). GujRERA's sizes came first; the readings' doubts are on each project's review screen.
- [ ] Review and publish the drafts.
- [ ] Check before publishing: Vida (brochure carpet 483, 529, 871, 1180 sq ft against GujRERA's 425, 468,
      747, 1004); Rajyash One (brochure prints an Ahmedabad RERA number, not the one on file); IFSCA (lease
      tender closed July 2025: is space still free); WTC (2019 brochure, Tower C studios only); The Ganga
      (its amenity list says "Narmada").
- [ ] Ask developers for unit sizes: Stella, Siban and The Identity print none. Bedrooms are still empty
      where a brochure gives only saleable area (Reva, Prana, Presente).
- [ ] Say sale, rent or lease per project (the 9 city offices are marked lease, unconfirmed).
- [ ] Prices and rents; photos the site may use; brochures for the 22 still missing.
- [x] Map pins for GIFT City Club and Grand Mercure (2026-12-24).
- [ ] Map pins for LIC, Prestige Fintech Tower, FlexOne,
      Savvy Pragya-2, the IFSCA building and the six unfinished buildings added on 2026-12-24.

**B. Before launch**

- [x] Admin screen for enquiries and visit bookings (`/admin/enquiries`, 2026-12-24).
- [x] Enquiries follow the CRM's status once a lead is in it (3A-3); switching it on is under
      "Resume here".
- [ ] Real one-time codes over WhatsApp (user, 2026-12-25, "mostprobably"): a Meta business number and an
      approved authentication template, then `SMS_PROVIDER=whatsapp`, the three `WHATSAPP_*` values and
      `SESSION_SECRET`.
- [ ] Legal and consent wording reviewed (see "Privacy: DPDP and GDPR"); RERA agent number; support
      email and social links; real visiting hours.
- [x] Deployment guide and data handover for a colleague (`docs/deployment.md`, 2026-12-25).
- [ ] Hosting, domain, backups of the database, `uploads/`, `private-files/`; copy the local data there.
- [x] Dropped: brochures are shown as the developer published them (user, 2026-12-31).
- [ ] A pre-launch security, speed and search-engine review (the security headers and the deploy and
      backup scripts, missing on 2026-12-24, are since built).
- [ ] Suggested, not agreed: error alerts (visitor analytics is built).

**C. Maps on OpenStreetMap** (user, 2026-12-24: "use the openstreetmap until we buy a domain for it")

Decided 2026-12-24: Leaflet with OpenStreetMap tiles; place suggestions as the visitor types (Photon).
Google Maps later, with a domain: Maps JavaScript, Places (New) and Routes APIs, one key restricted to the
site's address.

- [x] C1. A real map on the project page, with a location pin.
- [x] C2. Block map on real streets, GIFT SEZ shaded, a pin per block; pins too close to show apart are
      grouped and open on tap. Residential says "GIFT SEZ" only.
- [x] C3. Commute filter: any place (suggested as typed) or one of seven, by car or on foot, with time
      and distance by road. No live traffic, so the time-of-day, public transport and two-wheeler choices
      are gone.

**D. Admin, not built**

- [x] Editing FAQs, payment plans, towers, nearby places and which projects are featured (2026-12-25).
- [x] Dropped: brochures are shown as the developer published them (user, 2026-12-31).

**E. Later**

- [x] Units and booking counts are read by the `jobs` service on GujRERA's quarterly cycle.
- [x] CRM sending is built; switching it on is under "Resume here".
- [ ] Popular searches from real searches (the GIFT City terms are in the guide).
- [ ] Short videos (ShortyEdit added to this machine's Claude Code, needs sign-in; needs real photos).
- [ ] PropCompare commercial side: parked.

### Details by property type, brochure reading, enquiries screen (asked 2026-12-24; approved)

- [x] 1. "It has no screen for enquiries and visit bookings add this in the tasklist": an admin screen for
      enquiries and visit bookings.
- [x] 2. "make a structure of details for resedential and commercial projects that we need and show".
- [x] 3. "update that brochure reading module", porting what helps from PropCompare: "we might not need all
      that indepth details".
- [x] 4. Update "rera fetching module according to the property type" (residential / commercial / mixed).
- [x] 5. "start fetching data using it".
- [x] 6. "give me the list of properties so i can try to find the brochures": folder `brochures/` (not in git).
- [ ] 8. Brochures still to come. XChange Plaza and FlexOne are on the city's site: download needs a yes.
- [x] 9. Checked in a browser (2027-01-02): Details tab, review page, and "Read with AI" on the
      brochure's pages (not pressed: paid).
- [x] 7. GujRERA's booked counts are kept by the inventory job. The city site's vacant list is not
      tracked.

### GIFT City official data (asked 2026-12-24)

- [x] 1. "verify by their coordinates ... check if they fall in gift city boundary": checked against the
      OpenStreetMap outline (not an official boundary). All 45 naming GIFT City checked; 30 projects inside
      in all. The wider scan was stopped (user: only the "gift city" search results were needed).
- [x] 2. Official site: 71 buildings (17 residential, 54 commercial). All 15 private residential ones are on
      GujRERA; 42 commercial ones are not. SOBHA ELYSIA is at 46H and I; SHILP TWIN TOWERS is in Block 15.
- [x] 3. "make our knowledge base about gift city stronger": `docs/gift-city.md`.
- [x] 4. Official buildings GujRERA lacks, as drafts: finished offices with space, and unfinished ones
      named by plot (user, 2026-12-24: "we can also include under construction properties, even properties
      whose construction is about to start"). Added 13A, 13C, 14B, 14D & 14E, 15E, 15F (hidden on the
      city's site, so unconfirmed). Unclear use, not added: 14C, 14G, 24B, 38B, 47B. They publish only
      with a RERA number, or as lease only.
- [ ] 5. Later: "add commercial property support on propcompare ... then just pipe those details here".
      Parked (user, 2026-12-24: "keep propcompare commercial side off for now").

### Real properties (asked 2026-12-23; "okay, build it, go ahead")

- [x] 1. "first priorities is to get all the properties of rera, and i think there are about 48 of them":
      "Bring in all" on the Import screen; drafts only, skips what is already a project.
- [x] 2. "like propcompare where i upload a property and its rera number and then the details get extracted and
      fetched": Import (RERA) and New project (no RERA) both take a brochure.
- [x] 3. "most of commercial properties wont be available on rera": publishes without RERA with a reason
      (completed building, or lease only); `lib/rules/publish`.
- [ ] Fill in and publish the drafts: description, bedrooms, offers, prices or rent, amenities, photos,
      brochure. (The sample projects are already out of the database.)
- [ ] From the user: block numbers for ELYSIA (likely 46, its plot sits between two Block 46 plots) and
      TWIN TOWERS EAST; the commercial buildings that are not on RERA; an OpenRouter key if brochures
      are to be read by AI (it has never read a real one).
- [ ] Ask: of the 48 the user listed from GujRERA's search for "gift city", 27 are inside GIFT City and 21
      are outside it (Raysan, Randesan, Sargasan, Koba and further). Should the site ever show neighbours?
      They have no block number, so it would need a different location model.

### Phase 3: backend and data (user, 2026-12-23: "lets start phase 3")

Build our own backend in this repo, reusing PropCompare code. Database design:
[`docs/db-schema.md`](db-schema.md), which may be changed to fit the site's needs (user, 2026-12-23;
differences in [`docs/ui-data-needs.md`](ui-data-needs.md)). Stop after each step for review.

- [x] 3A-0 Data pipeline, map, areas and SEZ/DTA worked out (findings below; area names still need a yes)
- [x] 3A-1 Database: Postgres with Drizzle, catalogue tables, sample data loaded, site reading it through the
      same repositories; returns exactly what the sample files did
- [x] Cards one size: two fixed rows for sizes in place of unit boxes
- [x] Standalone PropCompare modules copied with their tests: GujRERA reader, SMS and WhatsApp sending, log
      redaction, rate limit, units (not wired up). Still to port with their step: brochure reader (needs its
      tables, `pdf-lib`, `sharp`, OpenRouter key), file storage in the cloud if one server is not enough.
- [x] Cards and filters count only the current side's units (a mixed project's offices no longer set its
      Residential price), one monthly line per card, size rows restyled
- [x] Home lines, "GIFT SEZ" on SEZ homes, metro distance on cards
- [x] "that x meter from y loc should be accurately counted from maps according to roads" (user, 2026-12-23):
      real projects are routed by `bun run metro:route` and OpenStreetMap is credited. Sample projects keep
      hand-typed figures. It starts from the plot's centre, not its gate; not yet spot-checked on the ground.
- [x] The short explanation pages for GIFT City's terms are the guide.
- [x] Step 1, real projects (user, 2026-12-23: "continue with step 1")
  - [x] Load Sobha Dream Heights and Regalia from the drafts and GujRERA, next to the samples
        (`data/real/`; 7 projects now).
  - [x] Metro distance along the roads for both (1.6 km and 2.2 km), `bun run metro:route`,
        OpenStreetMap credited on the project page
  - [x] Commercial project page: floor-group table (floors, use, units per floor, carpet) with plans on tap
        (Regalia has no plan images yet; a sample tower shows the tap with a placeholder)
  - [ ] User to confirm: offers (sale and rent / lease), Regalia "under construction" (its filing says
        100% built), and whether brochure floor plans may be shown
- [x] 3A-2 Server-checked codes, signed session, consent log, stored leads, private files. Real codes wait:
      WhatsApp setup is pending (user, 2026-12-23); then set `SMS_PROVIDER` and `SESSION_SECRET`.
  - [x] Store leads and consent in the database (user, 2026-12-23: "rn only store them in db")
  - [x] Campaign tags kept while the visitor moves between pages and tabs
  - [x] One-time codes checked on the server, signed session; "My enquiries" read from the database only
        for numbers proved by a real code (test codes prove nothing)
  - [x] Brochure and price sheet served from a private folder (`private-files/`) by 10-minute signed links
  - [x] Section bar on the project page no longer collides with the content under it
- [x] 3A-3 (built 2026-12-26 to `GIFT_LISTINGS_API_CRM.md`; "make sure the leads status stay synced in
      our enquiries tab") Send leads to a CRM endpoint (user, 2026-12-23: "crm would be preferrable"). No Adflow.
      Send the stored "pending" leads first. Brief for the CRM developer given in chat 2026-12-23:
      POST leads, POST site visits, status webhook back, lead search, opt-out, erasure, health; later
      visit change, call/WhatsApp taps, visit slots, advisors, inventory and prices.
      The format follows the CRM's schema where it differs (user, 2026-12-23): map in the sending step.
      Waiting: brief sent; the user will say when the endpoints are live.
- [x] 3B Admin (user, 2026-12-23: "email-password with authenticator using better auth, as used in
      popcompare so you can get the admin panel modules from there"; "finish the whole data ingestion
      pipeline and backend before we start uploading actual properties")
  - [x] 3B-1 Sign-in: email and password plus authenticator app, backup codes, no sign-up, first-admin
        script, admin shell
  - [x] Seeding must never wipe hand-added projects; database tests use their own database
  - [x] 3B-2 Projects and developers: add, edit, units, amenities, publish and unpublish
  - [x] 3B-3 Files: brochure and price sheet (private), photos and floor plans
- [x] 3C Ingestion
  - [x] 3C-1 Import a project from GujRERA by registration number (RERA, units, floor table, location,
        metro distance) as a draft
  - [x] 3C-2 Brochure pages: leave out pages, take photos and plans from pages
  - [x] 3C-3 Read a brochure with AI into draft fields for review. Built and tested against a stand-in;
        needs `OPENROUTER_API_KEY` (paid) before it has ever read a real brochure.
- [x] Go live: live at giftcitydekho.com. Still to set on the server: `SMS_PROVIDER` (real codes).
- [ ] Later: Google Maps place search (paid key), land-record checks (never private owners' records),
      "Compare" link to PropCompare.

**Data findings and decisions (2026-12-23)**

- GujRERA outlines are not plot boundaries (checked 2026-12-24): only 4 of 29 are within 10% of the
  registered land area (Regalia 5,410 vs 2,553 sq m; Stella 223 vs 6,515). Our copy is exact. Cause: drawings nobody checks (phases repeat one site, different developers overlap). Not drawn on
  any map (user, 2026-12-24: "remove it").
- The GIFT SEZ line was placed using those drawings, so it was checked again against OpenStreetMap: on
  its two road sides (north, east) it sits a median 4 to 5 m from the road. West and south not checked.
- Sources, in order: GujRERA (29+ projects in GIFT City, with outlines; filter by coordinates, store named
  fields only, credit it), then brochure, then PIKORUA (price, rent, payment plan, gated files), then a person
  approves. Trial drafts for Sobha Dream Heights and Regalia: `screens/research/*.draft.json` (local only).
- Brochures differ: read every page as a picture and check units against GujRERA. Match the RERA number on
  its code (CAA10420). Downloads carry no developer phone or email (user, "for now", with their permission).
- SEZ or DTA: GIFTCL's master plan; blocks 10-29 SEZ, 30 and up DTA; check coordinates against the line.
  SEZ homes are "dual use" (open to outsiders, lease only) or SEZ-only; dual use seen in SEZ Board papers for
  Shilp North Sky, Accolade and Prana, not yet for Marina, Shivalik Skyview or Presente.
- Who can buy a home (searched 2026-12-23): GIFTCL's tender for 46K/46L quotes the GR of 8 March 2021:
  the first 5,000 units may be bought and used by anyone, only for units started by 31 March 2023; an
  extension was applied for and none is announced. A Sobha draft agreement for later-allotted land (likely
  Elysia, uploaded 2025) still says only people working in GIFT City may live there (GR of 18 Oct 2017).
  Started after the cut-off: Sobha Elysia, Siban, Prana, Presente. Never publish "anyone can buy and live".
- Tenure (GIFTCL policy, Sept 2024): all land is 99-year leasehold, counted from the developer's agreement,
  so it applies to every home, not only SEZ ones. Never say "freehold".
- Areas: searched; no official or common names exist. The user accepts the four (West 10-29, Central 30-39,
  East Gate 40-48, GIFT One 49-58) only "if they are confirmed", so show block, zone and distance to a
  landmark unless the user says otherwise.
- Commercial units: a range per use, then a table by floor group (floors, use, units per floor, carpet from
  GujRERA; plan on tap), on the project page only. No "half floor" or "full floor" names.
- Decided (user, 2026-12-23, "go ahead with these options for now"): home project pages show "99-year
  leasehold" and "Who can live here: Ask us"; SEZ homes say "GIFT SEZ"; locations are block, zone and metro
  distance, no area names.

## Done

- 2027-01-02: F3 and F4 finished, F5 (newsletter) and F6 (sponsored banners) built and merged.
- 2026-12-21: Phase 1 foundation; Phase 2A Home, Search and Listings.
- 2026-12-22: Home page bugs fixed (`a9bdf52`).
- 2026-12-22: search bar with configuration and budget, Magicbricks filter list, commute filter (`d25d8be`).
- 2026-12-22: project page (2B-1), site visit booking, one "Filters" panel, footer, UI audit fixes.
- 2026-12-22: Phase 2B finished: one job per button, downloads with one-time code, new scrollbars (`5e5f4f6`),
  gallery and block map (`a3dea36`). Screenshots of the original requests are in `screens/requests/`.
- 2026-12-23: Phase 2 confirmed: search bar and rent budget follow-ups, 2C (Developers, Saved, My space, Menu,
  Legal, desktop pass), "Share list", 2D (data document, accessibility, speed) (`b4a72fc`).

## Session log

### 2027-01-02

- Project pages draw units booked and sale rates as graphs in place of the rate tables; one rate graph
  switches between over time (a smooth shaded line) and by size (columns) (sent live).
- Consents and disclaimers say "GiftCityDekho by PIKORUA"; everyone is asked to agree again (sent live).
- Banners sit beside news, events and articles, not between them, in four sizes picked in the admin (sent
  live).
- The admin asks for bedrooms only on homes (sent live).
- "Help me choose" offers an alert for the answers at its last step (sent live).
- In a mixed building, a unit GujRERA files as "Other" (a school, a large hall) is no longer listed as a
  home (sent live).
- The brochure screen no longer tells staff to remove pages with a developer's phone or email.
- A newsletter visitors can sign up to, which decides for itself when there is enough to send (sent live).
- Sponsored banners can be added in the admin and show on news, search results and guide pages, with view
  and tap counts (sent live).
- Google Alerts now bring only stories whose headline names GIFT City; bank deals and other passing
  mentions are cleared from the waiting list at the next read (sent live).

### 2026-12-31

- There is an Articles section and an admin editor with checks and free photos; no real draft has been
  written yet (on a branch).
- The first two real drafts are written and waiting in the local admin.
- Official news, circulars and their events go live by themselves; the News screen has tabs, ten to a
  page, and shows which feed found each item (on a branch).
- There are News, Rules and Events pages: IFSCA headlines appear by themselves, other news and events
  wait in a new admin "News" screen, events show on a month calendar where any day can be picked (on a
  branch).
- Fixed: in Hindi and Gujarati an event's source read "starting at".

### 2026-12-30

- Visitors who accept are counted: the admin's new Analytics screen shows visitors, median time, taps, where
  people stop, each project and each visitor's history, and each enquiry is Hot, Warm or Early by how much
  the person did and how long they spent.
- Homes, shops and offices with a balcony or terrace filed show a "RERA area" with its two parts.
- A floor table shows floors with the same use and figures on one line, on the site and in the admin.
- Home: the office needs button sits above the search and is more see-through; the search example is lighter
  and ends in "…" (branch `feature/requirements-link-above`, as is the rest of this day).
- Search: Buy is no longer applied unless picked (Home and "Help me choose"), so lease-only buildings show:
  "10000 sq ft office" finds LIC. Same branch.
- "No exact match" now reads "These come the closest" (three languages). Same branch.
- "square ft" and similar are read as sizes (15% either way, AI reader too); the closest are always shown when nothing
  matches, however far off (user: never say there is nothing). Same branch.
- Home's office needs button opens in a new tab. Same branch.
- Dark header (/requirements): hover colours the words only, no box. Same branch.
- Project overview is easier to scan: four key facts first, then grouped name and value rows. Same branch.
- Project page: no description under the overview; Property type names the spaces. Same branch.
- Project overview order (user): plot size, towers, storeys, total units; spaces by kind (number, sizes,
  floors, price); possession; then the rest. Same branch.
- Home: new hero photo, supplied by the user; the old photo and its credit are gone. Same branch.
- Open: the new hero photo has no photographer or licence recorded; get both before it is relied on.
- Open: check the odd one-off "homes" from the GujRERA import (Janaadhar Mangala 20,820; Prana 5,985 and
  23,524 sq ft). The user asked for no work on this for now.
- A large space search now answers with whole floors, units on one floor, or "we can ask the owner about part
  of it", with "Ask for this space"; staff edit the floor table, record the owner's answer and take floors read
  from brochures (on a branch).
- A visitor can request a quotation or a virtual tour from a project page and cancel it in "My enquiries"; staff see
  each kind apart (sent live).
- The insights page is gone: no page, links, IFSCA reading or admin screen (sent live).
- The admin's opening screen lists calculator rates and prices due a re-check.

### 2026-12-29

- Planned unit inventory, investor insights, price history and disclaimers.
- Units, booking counts and sale figures now read themselves from GujRERA daily; the admin shows what ran
  and holds back a filing that looks wrong (on a branch).
- Visitors can search units across projects by size and floor, see booking status on each project, and see
  a building floor by floor after a code (on the same branch).
- Impeccable is installed for design work, with its automatic design checks on.
- GujRERA is now read on its quarterly cycle, units and construction progress together, and a late
  filing is looked for until it arrives.
- The admin can fetch everything GujRERA has for a project into its empty fields, and links to the
  brochure and plans the developer filed.
- "GCD Certified" no longer lapses because RERA was read more than 90 days ago.
- All of the day's work was merged to `main` and deployed.
- There is an Insights page: how much of each project is booked, three shortlists with reasons, IFSCA's
  figures read each week and report figures typed in the admin, all dated (on a branch).
- In the admin, a tower marked Completed fills its progress with 100% (on the same branch).
- Upload forms say when a file is over 25 MB and show that it is being sent.
- The insights page, the tower fill and the upload message were merged to `main` and deployed.
- The Disclaimer page is much fuller and in three languages, and more screens and emails say they are not
  investment advice (on a branch).
- Project pages show past sale rates by year and the developer's filed estimate, each under its filing's
  date (on a branch).
- The disclaimers and sale rates were merged to `main` and deployed.

### 2026-12-28

- Search boxes show an example sentence the site can read; recent searches can be run again, removed or
  turned into an alert.
- Requirement alerts are proved by a test; they no longer send while travel times cannot be measured.
- A visitor can follow a project for construction progress with site photos, price, and rent or lease;
  staff publish each update in the admin (on a branch).
- The guide has a page for each of 27 topics, much longer, in three languages, with sources and official
  links. Two tax pages wait for a professional before they show on the live site.
- The calculators, visit changes and the CRM's visit times and advisors, and the new guide were sent live.

### 2026-12-26

- Ten calculators, with a full price sheet, rates editable in the admin and charges per project (on a
  branch).
- A visitor can move or cancel a booked visit; visit times and the project's advisor come from the CRM,
  and Call and WhatsApp taps are counted there (on a branch).
- Planned and approved the new features.
- Project pages show where their details come from and as of when, a "RERA registered" stamp, and
  "GCD Certified" when a listing is complete and current.
- Brochures and price sheets open in a new tab as page pictures after a number and code; no file to save.
- There is an events page, fed from a new admin screen.
- The site has a stamp-like logo.
- The search box reads sentences in English, Hindi and Gujarati, and shows what it understood as filters.
- Results say what fits and what differs; when nothing matches, the closest projects are shown.
- "Help me choose" asks three questions, and offers itself once a month.
- The results page has the search at the top, filled with what was typed, to change and search again.
- Visitors can ask to be told on WhatsApp or by email when a project newly matches their search, and can
  stop at any time. The admin shows what people asked for.
- There is a GIFT City guide in three languages, with a source and date for each term.
- An assistant answers questions from the guide and listings. It stays hidden until a model is chosen.

### 2026-12-25

- In the admin, unit types, towers, questions and files are tables you can scan and edit.
- Every amenity has a fitting icon.
- 18 drafts have pictures and floor plans from their own brochures; every project has 3 questions; mapped
  projects list the airport, station, hospital, university and Infocity.
- Fixed: the far places zoomed the project map out until its labels overlapped.
- Photos have their own admin tab, in sections; the public gallery now sorts them the same way.
- A published project keeps its live version until its changes are published.
- Pictures and facts from developers' and GIFT City's websites are on the drafts that had no brochure.
- The project is now called GiftCityDekho everywhere. The GitHub repository keeps its old name until its
  owner renames it.
- Drafts with a brochure now have descriptions, highlights, amenities and building facts from it.
- Fixed: copying a brochure reading into a project failed when a unit type was already listed.
- Phone numbers carry a country code; prices also show in AED or US$ at the day's rate.
- Two-tick consent, cookie banner, policy pages, "Your data" page, admin privacy requests, retention job
  and security headers are in place.
- A colleague can deploy from the repo: `docs/deployment.md`, `README.md`, and a data handover bundle.
  Rehearsed on an empty database: restore, build, all 31 sitemap pages answer.
- The code is on GitHub. The admin edits FAQs, towers, payment plans and nearby places, and chooses the
  projects featured on the Home page.
- Fixed: block pages failed on a site built before it had any blocks.

### 2026-12-24

- Jan-Mangla and Janaadhar Mangala are one estate (GIFTCL filed wings 45Q to 45V), now one draft. Its
  20,820 sq ft "home" row is a GujRERA oddity to check before publishing.
- Six unfinished office buildings from GIFT City's list added as drafts (43 listings). GujRERA has no
  GIFT City project we lack.
- Smart Life I and II are one project, "Smart Life" (two phases, 4 towers, 357 units). Pragya (15A) and
  Savvy Pragya-2 (15C1) stay apart: different plots and companies.
- The two WTC entries are one, "WTC Towers" (4 towers, 1,500 units, both registrations), as the user asked.
- Upgraded to Next.js 16 (the Active LTS; 15 stops getting security fixes on 31 Jan 2027).
- Real maps on the project and block pages, on OpenStreetMap, with GIFT SEZ shaded.
- Visitors can search any place to commute to, and see time and distance by road.
- The admin lists brochure downloads and site visits, with call, WhatsApp and a follow-up tick.
- The admin looks calmer and clearer: dark side menu, tabs with round counts, numbered projects.
- Sample data removed; cards name the nearest landmark; the admin shows what each project lacks.
- 9 buildings have brochures and 9 are read (about $1.22 in all).
- 39 real listings are loaded from GujRERA and the GIFT City site, all with sizes and a description.
- Projects show building facts that suit their type; the brochure reader asks by type and reads
  Regalia and Dream Heights correctly (about $0.10 a brochure).
- The official GIFT City building list, zones and documents are written up in `docs/gift-city.md`.
- GIFT City's GujRERA projects were re-checked by coordinates; the count is still 30.

### 2026-12-23

- Phase 2 checked and confirmed; Phase 3 plan written.
- Data sources, map, areas and SEZ/DTA rules researched from GujRERA, GIFTCL and SEZ Board documents.
- Phase 2 committed. The site now runs on a local database and looks the same; cards are one size.
- Residential and Commercial each show and filter only their own units; rent in one, lease in the other.
- Phase 3 work committed.
- SOBHA Dream Heights and Regalia show as real projects, with walking distance to the metro and a
  floor-by-floor table for Regalia. Not committed.
- Fixed: a running dev server failed on every page after a database column was added.
- Cards outline and lift on hover; Listings has a Residential / Commercial switch.
- Visit bookings and downloads are saved in the database with the consent given.
- One-time codes are checked on the server; brochures come only through links that expire.
- A lead now carries the campaign it came from, even after moving between pages.
- The project page's section bar reads cleanly while scrolling.
- Commits carry no AI credit; the earlier commits were cleaned before any push.
- Both real projects offer their brochure, without developer phone numbers or emails.
- There is an admin: sign in with an authenticator app, add and publish projects, upload files.
- A draft project can be imported from GujRERA; brochure pages become photos and plans.
- The admin has a side panel and was rebuilt with Astryx.
- One button brings in every GIFT City project from GujRERA; 30 found, 26 new drafts beside the 2 already on the site.
- A project not on RERA can be published when it is completed or lease only.
- A brochure can be added while creating a project.

### 2026-12-22

- Home, Search, Listings, project page, gallery, blocks, developers, Saved, My space, Menu and legal pages all
  work on phone and desktop; downloads and visit booking work with a test code.
