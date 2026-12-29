# 0008: Places are shapes, and a circle is a point with a radius

- Status: accepted, except that [0009](0009-places-from-files.md) removes the drawing tools
- Date: 2026-12-28

## Context

Memories don't always have an exact spot. The author needs pins, lines, polygons, and circles of any size, where a circle can mean "somewhere around here". Rides arrive as TCX or GPX files.

## Decision

- An entry has one shape: a point, a line, or a polygon, saved as GeoJSON.
- GeoJSON has no circles, so a circle is saved as a point with a radius in meters. It only becomes a polygon when drawn.
- [Terra Draw](https://github.com/JamesLMilner/terra-draw) provides the drawing tools.
- Ride files are read in the browser. Only the simplified route and its dates are sent and saved, never the file, heart rate, or other fitness data.
- A title is optional. Without one, an entry goes by its date label, such as "Summer 1994", and otherwise by its dates.

## Alternatives

- **Save circles as polygons:** nothing extra to store, but the center and radius are lost, so resizing one later is guesswork.
- **Write our own drawing tools:** fewer dependencies, but dragging and reshaping on both mouse and touch is a lot to get right.
- **Upload and keep ride files:** preserves everything, but they are large and hold data atlas doesn't show.

## Consequences

- Routes are simplified to within about 5 meters, which keeps the map quick to load. Keep the original files if you want every point.
- An entry can't combine shapes, such as a route and a separate pin.
