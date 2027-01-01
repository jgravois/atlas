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
- a place on the map: a pin, route, or area from a GeoJSON, TCX, or GPX file. An area can mean "somewhere around here"
- longform markdown text
- zero or more photo or album links
- zero or more tags, which ignore capital letters
- a visibility: public (the default) or hidden

## Walkthrough _(proposed)_

Anyone can browse the map and read public entries without logging in. To add to it, the author does this:

1. Log in at `/login`, which the site doesn't link to, and see all of your entries on the map, including hidden ones.
2. Add an entry by dropping a GeoJSON, TCX, or GPX file onto the map, or choosing one.
3. If the file has timestamps, the date is prefilled. Correct it or enter it by hand.
4. Write something, add photo links, hide the entry if it shouldn't be public, then save.
5. Return later to browse the map, and read or edit entries. Clicking a tag narrows the map and list to entries that have it.

## Scope

### v1

- Evergreen browsers only
- Viewing entries works well on any screen size; authoring is designed for desktop
- The map is a globe, and the landing page always shows all of it
- Light or dark to match the device, with no setting to change it
- Places come from files, not drawing tools: see [decision 0009](decisions/0009-places-from-files.md)
- Render markdown
- Deployed on Fly.io, and easy for someone else to deploy as their own: see [decision 0004](decisions/0004-stack-and-hosting.md)
- Edit and delete entries
- GeoJSON, TCX, and GPX import. The back catalog is about three dozen meaningful rides, mostly TCX files from Garmin
- Keep only the route and its dates from imported files, and discard heart rate and other fitness data
- Save coordinates with at most six decimals, which is about 10 centimeters
- Links to photos and albums, with inline images where possible
- Public reading, with login required for authoring and for seeing your own hidden entries
- Hide or unhide individual entries
- Tag entries, and filter by one tag at a time: see [decision 0010](decisions/0010-tags.md)
- Full export of entries, routes, and photo links _(proposed)_

### Later

- Passkeys, with the password to set up the first one and as a way back in
- Date and place from a photo's EXIF data
- Search for a place by name _(proposed: moved here from v1, since it was mostly for finding where to draw)_
- Import several ride files at once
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
- Drawing or editing shapes on the map
- Accounts, signup, or several authors in one deployment

## Open questions

- **Location precision:** should a public entry be able to show an approximate place, for example near someone's home?
