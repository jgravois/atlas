# 0009: Places come from files, not drawing tools

- Status: accepted
- Date: 2026-12-29

## Context

[Decision 0008](0008-places-as-shapes.md) added tools for drawing pins, lines, polygons, and circles. They were a lot of code and a large dependency for something other tools already do well, and the owner wants atlas to be simpler.

## Decision

- Remove the drawing tools and Terra Draw.
- An entry's place comes from a GeoJSON, TCX, or GPX file, dropped on the map or chosen. To change it, use another file.
- A GeoJSON file can hold one pin, one area, or any number of lines. A `name` becomes the title.
- Entries already saved as circles still work, but there is no way to make new ones. An area can mean "somewhere around here" instead.

## Alternatives

- **Keep only the pin tool:** makes the simplest entries quicker to write, but keeps a second way to do the same thing.

## Consequences

- Every entry needs a file, even for a single spot. A site such as [geojson.io](https://geojson.io) can make one.
