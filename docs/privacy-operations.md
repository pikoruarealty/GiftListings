# Privacy operations

What people do around the site's code to keep to the DPDP Act and Rules (and the GDPR where it
applies). A draft for the business and its lawyer; `lib/config/privacy.ts` holds the contact and
retention values the site shows.

## What is processed

| Data                                                     | Why                                 | Where                    | Kept                                                              |
| -------------------------------------------------------- | ----------------------------------- | ------------------------ | ----------------------------------------------------------------- |
| WhatsApp alert: number, search, language, what was sent  | Send the alerts asked for           | `alert`, `alert_project` | With the person's record                                          |
| Email alert: address, search, language, what was sent    | The same                            | `alert`, `alert_project` | Unconfirmed 1 week; stopped 1 year; else 2 years after last asked |
| Project follow: number or address, project, topics, sent | Send updates on that project        | `follow`, `follow_sent`  | As alerts                                                         |
| Name, phone, email (if corrected)                        | Answer a download or visit request  | `customer`               | 2 years after last contact                                        |
| Enquiries and visits, campaign tags                      | Follow up; know which advert worked | `enquiry`, `site_visit`  | 2 years after last contact                                        |
| Pages, time and taps, only after "Accept"                | See how the site is used; lead tier | `browsing_event`         | 13 months, or with the person when erased                         |
| Ticks, wording version, language, time, page, browser    | Proof of consent                    | `consent_log`            | Kept without name and number after erasure                        |
| One-time code (scrambled) and number                     | Confirm the number                  | `otp_challenge`          | About 2 days                                                      |
| Privacy requests and answers                             | Meet the person's rights            | `privacy_request`        | With the person's record                                          |
| Which admin saw or changed what                          | Security (rule 6)                   | `access_log`             | 13 months                                                         |
| Admin sign-ins with internet address                     | Security                            | `sessions`               | While the session lives                                           |

## Who else handles it (each needs a written contract before launch)

| Processor                                | What it gets                                                                                                                                                                                                                                                           |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hosting and backup provider (not chosen) | Everything, encrypted at rest and in backups                                                                                                                                                                                                                           |
| Meta (WhatsApp) or 2Factor (SMS)         | Number and code; Meta also the alert messages                                                                                                                                                                                                                          |
| Brevo                                    | Email address and the alert message. Only when `BREVO_API_KEY` is set                                                                                                                                                                                                  |
| PIKORUA's CRM                            | Enquiries and visits, and a visitor's new time or cancellation. Opt-outs and verified deletion requests are passed on; its super admin decides deletions, and our 2-year clean-up is not sent to it. Call and WhatsApp taps, with no personal data and not stored here |
| OpenStreetMap, Photon, routing servers   | Visitors' internet address (map pictures); typed places                                                                                                                                                                                                                |
| OpenRouter and its model provider        | Typed searches the rules cannot read, and assistant questions (numbers and emails removed). Only when a model is set; requests refuse providers that keep or train on data. Conversations are not stored. Admin drafting of Hindi and Gujarati sends listing text only |

## Routine

- **Daily:** `bun run privacy:retention` on the server (a cron line is in `docs/deployment.md`).
- **Daily:** open Admin, Privacy. Answer each request before its due date. The site does not send the
  answer: call or message the person, after confirming it is them if the request says it is not proven.
- **Before calling anyone:** an enquiry marked "Do not contact" is not called or messaged, and is taken
  off any list or CRM.
- **Quarterly:** remove admin accounts no longer needed; read the access log for anything odd; restore a
  backup to check it works.

## A data breach

A breach is any loss, leak or unwanted access to personal data.

1. Stop it: take the site or the account offline, change passwords and `BETTER_AUTH_SECRET`,
   `SESSION_SECRET` and provider keys.
2. **Within 6 hours** of noticing: report to CERT-In (incident@cert-in.org.in).
3. **Without delay:** tell the Data Protection Board of India what happened, and tell each affected
   person in plain words what was exposed, what it may mean, what was done, what they should do and whom
   to contact.
4. **Within 72 hours:** send the Board the full account (cause, numbers affected, steps taken).
5. Where the GDPR applies: tell the data protection authority within 72 hours.
6. Write down what happened and what changed, and keep it.

Confirm these periods and addresses with the lawyer before relying on them.

## Wording for people, not screens

- **Call:** "I am calling from PIKORUA Realty about your request for <project>. Is this a good time?
  If you would rather we did not call, tell me and we will stop."
- **WhatsApp, first message:** "This is PIKORUA Realty, replying to your request for <project>. Reply
  STOP and we will not message you again."
- **In person (site visit):** "We note your name and number to follow up on this visit. You can ask us to
  delete them at any time."

Marketing messages and calls also need the phone rules in India (TRAI: registered sender and numbers,
do-not-disturb) and Meta's WhatsApp opt-in rules. Use the optional tick as the list, and check with the
lawyer before any campaign.

## Still needed from the business

- Legal name, address, privacy email, contact person and hosting place (`lib/config/privacy.ts`).
- A lawyer to review the policies, consent wording and this page; a native reader for Hindi and Gujarati.
- Contracts with the processors above.
- A decision on marketing to people in the EU or UK: if so, a representative in each.
