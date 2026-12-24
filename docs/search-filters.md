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

| Filter                                         | Status                                 |
| ---------------------------------------------- | -------------------------------------- |
| Block (one or many)                            | Built                                  |
| SEZ / DTA (Commercial only)                    | Built                                  |
| Metro station within 500 m / 1 km              | Built                                  |
| Commute time (any place, car or foot, limit)   | Built on real roads                    |
| SEZ processing / non-processing area           | Possible from `sez_subtype`, not built |
| Approving authority                            | Possible from RERA data, not built     |

## Commute time

Time and distance by road from the OpenStreetMap routers (`lib/geo/travel-times`), without live
traffic, so there is no time of day and no public transport. Places are found through Photon
(`lib/geo/places`). Both are shared free services: see `lib/config/maps.ts`.
