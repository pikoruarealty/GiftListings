# Search filters

## Magicbricks: what it offers

Magicbricks refused automated access on 2026-12-22 (403 Access Denied), so this list was **not**
read from the site. "Reported" means third-party scraper documentation mentions it; "Unconfirmed"
means it comes from general knowledge of the portal. Check the live filter panel before relying on it.

| Filter                                            | Source      | Our decision                             |
| ------------------------------------------------- | ----------- | ---------------------------------------- |
| Buy / Rent                                        | Reported    | Built (Buy, Rent, Lease)                 |
| Budget range                                      | Reported    | Built (sale prices only)                 |
| BHK                                               | Reported    | Built                                    |
| Property type                                     | Reported    | Built (per mode)                         |
| Area range                                        | Reported    | Built (carpet area)                      |
| Locality                                          | Reported    | Built (blocks)                           |
| Construction status                               | Reported    | Built (stage)                            |
| Furnishing                                        | Reported    | No data in the schema                    |
| Posted by (owner / agent / builder)               | Reported    | Not relevant: every lead goes to PIKORUA |
| RERA registered                                   | Reported    | Built                                    |
| Sort                                              | Reported    | Built                                    |
| Possession in                                     | Unconfirmed | Built (by year)                          |
| Amenities                                         | Unconfirmed | Built                                    |
| With photos                                       | Unconfirmed | Built                                    |
| Builder / developer                               | Unconfirmed | Built                                    |
| New / resale                                      | Unconfirmed | No data in the schema                    |
| Bathrooms, balconies, parking, facing, floor, age | Unconfirmed | No data in the schema                    |

## GIFT City specific

| Filter                                       | Status                                 |
| -------------------------------------------- | -------------------------------------- |
| Block (one or many)                          | Built                                  |
| SEZ / DTA (Commercial only)                  | Built                                  |
| Metro station within 500 m / 1 km            | Built                                  |
| Commute time (any place, car or foot, limit) | Built on real roads                    |
| SEZ processing / non-processing area         | Possible from `sez_subtype`, not built |
| Approving authority                          | Possible from RERA data, not built     |

## Commute time

Time and distance by road from the OpenStreetMap routers (`lib/geo/travel-times`), without live
traffic, so there is no time of day and no public transport. Places are found through Photon
(`lib/geo/places`). Both are shared free services: see `lib/config/maps.ts`.

## Typed searches and matching

The search box reads sentences ("3 bhk near metro under 1.5 cr with pool") in English, Hindi,
Gujarati, and Hindi or Gujarati typed in English letters. `lib/match/parse` does it by fixed rules;
`lib/match/understand` turns the result into an ordinary `/listings` address, so everything understood
is a filter chip that can be removed. Words left over are searched as a project or developer name,
else sent to a small model when one is set (`OPENROUTER_SEARCH_MODEL`, `lib/ai/search-reading`), else
listed as "Not used".

One matcher (`data/catalog/match`) answers the filters, the search box and the "Help me choose"
questions:

- Offer, bedrooms, type, size and budget must all be met by the same unit type.
- A price on request stays in budget results, marked, and sorts after known prices.
- Anything else the listing does not say (bedrooms, amenities, metro distance) is not a match.
- When nothing matches, up to six nearest projects are shown, each saying what differs. They are not
  counted.

Amenities asked for by a search (`has=pool,gym`) are matched by kind (`lib/match/features`), since
developers name one thing many ways. The filter panel's amenity list still matches by catalogue entry.
