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
