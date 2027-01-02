# Questions for the lawyer

Everything waiting on a lawyer (or accountant), in one place, to go through together once the site is
built (user, 2027-01-02: "keep the lawyer things aside and together in a file for now, will see all that
together once we build it all"). Add new points here, not to `docs/TASKS.md`. Points marked "unverified"
or "from memory" are not checked facts.

## Wording to read (all drafts)

- Privacy, cookie, consent and terms pages (`lib/config/legal.ts`); contact and retention values
  (`lib/config/privacy.ts`, PIKORUA's legal name and address still empty).
- Consent wording for enquiries, alerts, project updates, and browsing analytics (`lib/config/consent.ts`),
  and the newsletter.
- The Disclaimer page (`lib/config/disclaimer.ts`) and the "not investment advice" lines on screens,
  emails and WhatsApp templates.
- `docs/privacy-operations.md`: processors, breach steps and their periods and addresses, call and message
  wording, staff notice.
- Policy pages stay in English in Hindi and Gujarati until their wording is settled.

## Privacy (DPDP and GDPR)

- Wording and languages: are all 22 needed?
- DPDP Rule 8(3) (keep at least a year) against a GDPR request to delete.
- The MeitY corrigendum of 16 December 2025.
- Age check.
- OpenStreetMap tiles load without consent.
- May Call and WhatsApp taps be counted without the cookie "Accept"? They name no one.
- The sorting of leads into Hot, Warm and Early from their browsing.
- Marketing to people in the EU or UK would need a representative in each.

## Marketing and messages

- TRAI rules for calling and messaging leads; Meta's WhatsApp opt-in rules; check before any campaign.
- CERT-In breach report within 6 hours (from memory, unverified).
- The newsletter goes out with no person reading the issue first.
- Sponsored banners: the "Sponsored" label and disclaimer lines, advertising rules (ASCI, RERA where an
  advertiser sells property; from memory), and terms with advertisers.
- Banner views and taps are counted as daily totals without the cookie "Accept": nothing about the person
  is kept.

## Property and RERA

- PIKORUA's GujRERA agent registration number: likely needed on the site, and for forwarding enquiries.
- GujRERA orders on project advertisements (registration number, website, QR) and RERA s.10 on misleading
  claims (secondary sources or memory).
- Publishing past sale rates and the developer's filed estimates.
- Property advice and SEBI's adviser rules (understood to be outside them; from memory).
- Two tax guide pages stay hidden until a chartered accountant or lawyer is named on them
  (`lib/config/guide/tax.ts`).
- Calculator rates (GST, stamp duty, registration, TDS, lending limits) have not been checked by an
  accountant or lawyer (`lib/config/calc-rates.ts`).

## Rights to show other people's material

- Developers' brochures are attached as received, and their pictures and floor plans are shown. FlexOne's
  says "Private and confidential. Not for distribution". Developers' permission has not been asked.
- Developers' GujRERA site photos, shown and sent in project updates.
- The Home page's hero photo: no photographer or licence is recorded.
- News headlines and links from newspapers, Google Alerts and PropShort. Google's terms (India, 30 July 2026) say others' content needs their permission "or as otherwise allowed by law"; no separate terms for
  Alerts feeds were found.
- GIFT City's updates list (`api.giftgujarat.in/api/updates`), the public address its own site reads: it is
  undocumented, and on 2027-01-02 the site had no terms or robots file at the usual addresses. We show its
  headlines, links and coming events.
- IFSCA headlines and links: its home page and site map link no reuse policy. A web search summary says its
  Disclaimer page (https://ifsca.gov.in/Pages/Contents/Disclaimer) allows linking to the home page on
  telling IFSCA in writing; the page's text could not be read (unverified).
- Market report figures (Knight Frank's terms bar reproducing a report "wholly or in part").

- Consent wording and disclaimers name "GiftCityDekho by PIKORUA" (2027-01-02). Confirm a brand name is enough
  there, or whether the registered business name must appear too. The privacy policy still says "PIKORUA Realty".
