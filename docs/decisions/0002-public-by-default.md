# 0002: Entries are public by default and can be hidden

- Status: accepted (items marked _proposed_ await confirmation)
- Date: 2026-12-28

## Context

Atlas was first imagined as fully public, with login only for authoring. That suits its open-source spirit, but some memories are too personal to publish, or involve other people.

## Decision

- Anyone can read public entries without logging in.
- New entries are public unless the author hides them.
- Creating, editing, hiding, and deleting entries requires login.
- _Proposed:_ a hidden entry is visible only to its owner, not to other accounts.
- _Proposed:_ the editor always shows whether an entry is public or hidden, before it is saved.

## Alternatives

- **Everything public:** simplest, but sensitive memories would have to be left out.
- **Private by default:** safer against mistakes, but works against the open spirit of the project.

## Consequences

- Hidden entries must be excluded on the server everywhere: map data, lists, next/previous, random, and direct links. A direct link to one returns "not found".
- A hidden entry's photo links and route need the same protection as its text. Atlas can't control the photos themselves: see [decision 0003](0003-link-to-photos.md).
- Hiding an entry later can't recall copies already made by search engines or visitors.
