# Spec

A living document: edit it as the plan changes. Items marked _(proposed)_ haven't been confirmed yet.

## Why

Memory gets fuzzier with age, and paper journals have never lasted more than a couple of pages. Atlas should make recording a memory easy enough to become a habit.

## Who it's for

One person per deployment: its owner. Anyone else who wants a journal deploys their own copy, with their own data. See [decision 0006](decisions/0006-one-journal-per-deployment.md).

## Entries

An entry has:

- a title, if you want one. Without it, the entry goes by its date label, such as "Summer 1994", and otherwise by its dates
- a date, which can be approximate, such as "summer 1994" _(approximate dates in v1: proposed)_
- a place on the map: a pin, line, polygon, or circle, or a route from a TCX or GPX file. A circle can mean "somewhere around here"
- longform markdown text
- zero or more photo or album links
- a visibility: public (the default) or hidden

## Walkthrough _(proposed)_

Anyone can browse the map and read public entries without logging in. To add to it, the author does this:

1. Log in and see all of your entries on the map, including hidden ones.
2. Add an entry by dropping a TCX or GPX file onto the map, or by drawing a place on it.
3. If the file has timestamps, the date is prefilled. Correct it or enter it by hand.
4. Write something, add photo links, hide the entry if it shouldn't be public, then save.
5. Return later to browse the map, and read or edit entries.

## Scope

### v1

- Evergreen browsers only
- Viewing entries works well on any screen size; authoring is designed for desktop
- Light or dark to match the device, with no setting to change it
- Draw pins, lines, polygons, and circles: see [decision 0008](decisions/0008-places-as-shapes.md)
- Search for a place by name
- Render markdown
- Deployed on Fly.io, and easy for someone else to deploy as their own: see [decision 0004](decisions/0004-stack-and-hosting.md)
- Edit and delete entries
- TCX and GPX import. The back catalog is about three dozen meaningful rides, mostly TCX files from Garmin
- Import several files at once, creating one hidden entry per file to review and publish _(proposed)_
- Keep only the route and its times from imported files, and discard heart rate and other fitness data _(proposed)_
- Links to photos and albums, with inline images where possible
- Public reading, with login required for authoring and for seeing your own hidden entries
- Hide or unhide individual entries
- Full export of entries, routes, and photo links _(proposed)_

### Later

- Passkeys, with the password to set up the first one and as a way back in
- Date and place from a photo's EXIF data
- Date picker or slider to filter the map
- Next and previous entry, chronologically
- Random entry
- Rich text editor
- Clustering or vector tiles, if the number of entries calls for it

### Non-goals

- Fitness tracking: daily workouts and training stats don't belong here
- Offline support
- Storing photos: see [decision 0003](decisions/0003-link-to-photos.md)
- Productizing: no billing, marketing, or growth features
- Accounts, signup, or several authors in one deployment

## Open questions

- **Location precision:** should a public entry be able to show an approximate place, for example near someone's home? Should routes have their start and end trimmed for the same reason?
- **Backups:** where should the off-Fly copy of the database go?
