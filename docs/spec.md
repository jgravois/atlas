# Spec

A living document: edit it as the plan changes. Items marked _(proposed)_ haven't been confirmed yet.

## Why

Memory gets fuzzier with age, and paper journals have never lasted more than a couple of pages. Atlas should make recording a memory easy enough to become a habit.

## Who it's for

One person: its author. Someone close to them could also be given an account and keep their own journal. It is not a product.

## Entries

An entry has:

- an owner
- a title _(proposed: used in the list and on the map)_
- a date, which can be approximate, such as "summer 1994" _(approximate dates in v1: proposed)_
- a place on the map: a point, or a route from a TCX or GPX file
- longform markdown text
- zero or more photo or album links
- a visibility: public (the default) or hidden

## Walkthrough _(proposed)_

Anyone can browse the map and read public entries without logging in. To add to it, the author does this:

1. Log in and see all of your entries on the map, including hidden ones.
2. Add an entry by dropping in a TCX or GPX file or picking a place on the map.
3. If the file has timestamps, the date is prefilled. Correct it or enter it by hand.
4. Write something, add photo links, hide the entry if it shouldn't be public, then save.
5. Return later to browse the map, and read or edit entries.

## Scope

### v1

- Evergreen browsers only
- Viewing entries works well on any screen size; authoring is designed for desktop
- Light or dark to match the device, with no setting to change it
- Create point entries, with a geocoder to find places
- Render markdown
- Deployed on Fly.io: see [decision 0004](decisions/0004-stack-and-hosting.md)
- Edit and delete entries _(proposed)_
- TCX and GPX import. The back catalog is about three dozen meaningful rides, mostly TCX files from Garmin
- Import several files at once, creating one hidden entry per file to review and publish _(proposed)_
- Keep only the route and its times from imported files, and discard heart rate and other fitness data _(proposed)_
- Links to photos and albums, with inline images where possible
- Public reading, with login required for authoring and for seeing your own hidden entries
- Hide or unhide individual entries
- Full export of entries, routes, and photo links _(proposed)_

### Later

- Date picker or slider to filter the map
- Next and previous entry, chronologically
- Freehand lines and polygons
- Random entry
- Rich text editor
- Clustering or vector tiles, if the number of entries calls for it

### Non-goals

- Fitness tracking: daily workouts and training stats don't belong here
- Offline support
- Storing photos: see [decision 0003](decisions/0003-link-to-photos.md)
- Productizing: no billing, marketing, or growth features
- Open public signup _(proposed: accounts are created by invitation)_

## Open questions

- **Location precision:** should a public entry be able to show an approximate place, for example near someone's home? Should routes have their start and end trimmed for the same reason?
- **Shared memories:** can one entry belong to several people? See [decision 0001](decisions/0001-support-multiple-accounts.md).
- **Backups:** where should the off-Fly copy of the database go?
