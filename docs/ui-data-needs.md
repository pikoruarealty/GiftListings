# UI data needs

The full per-screen field list is still to be written (Phase 2D). Mismatches found so far:

## UI needs it, schema lacks it

| Need                                                                      | Where                                        | Note                                                            |
| ------------------------------------------------------------------------- | -------------------------------------------- | --------------------------------------------------------------- |
| Residential `rent` offer mode                                             | Search, Listings                             | Schema `offer_modes` has only buy and lease                     |
| Commute destinations (name, lat, lng)                                     | Listings filters                             | New table or config; estimates need a routing provider          |
| Advisor per project                                                       | Project page, lead forms                     | No project-advisor link; one advisor is used                    |
| Unit type on a site visit                                                 | "Book site visit" on a unit (Phase 2B)       | `site_visit` has no `configuration_id`; an enquiry can carry it |
| Furnishing, bathrooms, balconies, parking, facing, floor, new/resale, age | Wanted in filters and the unit overview card | Not in the schema, so not shown                                 |
| Social links, support email                                               | Footer                                       | Site config, not the DB; hidden until provided                  |
| Customer with no name                                                     | Brochure and price sheet downloads           | Only the number is asked, so `customer.name` must be nullable   |

## Replace before real data

Every item carries `MOCK-DATA:` in the code (search for it). `lib/mock-data.test.ts` fails if a
mock file or placeholder is unmarked, or a marked file is missing from this list.

| Where                                                             | What is fake now                                                                  | Replace with                                                                                                         |
| ----------------------------------------------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `data/index.ts`, `data/client.ts`                                 | Point at the mocks                                                                | Real repositories and services                                                                                       |
| `data/mock/`                                                      | Project, block and developer reads; commute estimates                             | Real database and routing provider                                                                                   |
| `data/mock/`                                                      | OTP (fixed code, nothing sent), leads (saved in the browser only), unsigned token | Real OTP, lead delivery and server session, lasting about a year so a visitor is verified once. Needed before launch |
| `data/seed/`                                                      | Every project, developer, price, RERA number, amenity, FAQ and payment plan       | Real data, then delete the folder                                                                                    |
| `public/placeholders/`                                            | All pictures, floor plans, brochure, price sheet and map                          | Real media                                                                                                           |
| `lib/config/visits.ts`                                            | Site visit hours (assumed 10 am to 6 pm, every day)                               | PIKORUA's real visiting hours                                                                                        |
| `lib/placeholders.ts`, `components/home/block-card.tsx`           | Block pictures                                                                    | Real block images                                                                                                    |
| `components/ui/project-image.tsx`                                 | Artwork for a missing photo                                                       | Final "no photo" artwork                                                                                             |
| `data/seed/`                                                      | Block positions on the schematic map (`mapGeometry`)                              | Real block layout                                                                                                    |
| `components/project/info-sections.tsx`                            | Location map                                                                      | Real map                                                                                                             |
| `lib/config/site.ts`                                              | Brand name, site address, social links, support email                             | Real values. Advisor and phone numbers are already real                                                              |
| `lib/config/legal.ts`, `lib/config/consent.ts`                    | Legal pages, disclaimer and consent wording                                       | Counsel-reviewed text                                                                                                |
| `app/(plain)/kit/page.tsx`, `app/(plain)/kit/kit-interactive.tsx` | UI kit review page                                                                | Remove                                                                                                               |
