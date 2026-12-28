# 0003: Link to photos instead of storing them

- Status: accepted (items marked _proposed_ await confirmation)
- Date: 2026-12-28

## Context

The photos already live in Google Photos albums. Storing copies would make atlas responsible for uploads, resizing, storage, and backups.

Google's options are limited:

- Since March 31, 2025, apps can only read [albums and photos they created](https://developers.google.com/photos/support/updates) through the Library API.
- The Picker API lets a user select existing photos, but its [image URLs last 60 minutes and need an access token](https://developers.google.com/photos/picker/guides/media-items), so they can't be embedded in a public page.
- A photo's share link opens a Google web page. It is not an image file. Third-party tools can extract an image URL from it, but we found no Google documentation promising that those URLs keep working.

## Decision

- Atlas stores links, never image files.
- _Proposed:_ an entry can have a link to an album or photo page, plus optional image URLs to show inline.
- _Proposed:_ image URLs can come from any host. If one fails to load, the reader sees the link instead.
- _Proposed:_ no Google API integration.

## Alternatives

- **Store photos in atlas:** the most durable option, but the most to build and back up. It can be added later.
- **Copy selected photos through the Picker API:** still means storing files, and adds Google login setup.

## Consequences

- Hosting and backups stay small.
- Photos depend on Google and on the albums staying shared. An export contains links, not images.
- Hiding an entry hides its links in atlas, but anyone who already has a Google share link can still open it.
