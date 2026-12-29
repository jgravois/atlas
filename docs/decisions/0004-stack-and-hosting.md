# 0004: SvelteKit, MapLibre, and SQLite on Fly.io

- Status: accepted (items marked _proposed_ await confirmation)
- Date: 2026-12-28

## Context

The first pass used Sapper, Leaflet, and a separate Sequelize API on PostGIS. Sapper has been replaced by SvelteKit. Atlas has one author, few writes, no stored photos, and nothing in v1 that needs spatial queries.

## Decision

- SvelteKit serves both the site and the API.
- MapLibre draws the map.
- SQLite stores the data, with points and routes saved as GeoJSON. We use Node's built-in SQLite module, so there is no native package to install.
- Fly.io hosts it: one machine, with the database on an attached volume.
- TypeScript throughout.
- [OpenFreeMap](https://openfreemap.org/) for the basemap. It is free and needs no API key.
- _Proposed:_ [Nominatim](https://operations.osmfoundation.org/policies/nominatim/) for geocoding, called from our server. Its public service allows at most one request per second, forbids autocomplete, and requires caching, an identifying User-Agent or Referer, and attribution. Search therefore runs on submit, not on each keystroke.
- Backups outside Fly are downloaded with `scripts/backup.sh`, run by hand.

## Alternatives

- **PostGIS:** better for spatial queries, but it is another service to run, pay for, and back up.
- **Leaflet:** simpler, but built around raster tiles. MapLibre handles vector basemaps and many routes better.

## Consequences

- A Fly volume attaches to only one machine, so atlas can't run several copies and deploys may cause brief downtime. That is fine for a journal.
- Fly takes daily snapshots and keeps them for five days by default, but [advises against relying on them as the primary backup](https://docs.fly.io/volumes/overview).
- At [prices checked on 2026-12-28](https://docs.fly.io/about/pricing), an always-on machine with 512 MB of memory and a 1 GB volume costs about $4 a month.
- Moving to PostGIS later means a data migration, which GeoJSON keeps manageable.
