# 0001: Support multiple accounts, design for one

- Status: superseded by [0006](0006-one-journal-per-deployment.md)
- Date: 2026-12-28

## Context

Atlas is for its author, with no plan to productize it. The schema and interface should still allow someone close to them to create an account and start journaling.

## Decision

- Accounts are part of the schema from the start, and every entry belongs to an account.
- The interface works for more than one account, but we don't build features that only matter at product scale.
- _Proposed:_ each entry has exactly one owner, and new accounts are created by invitation.

## Alternatives

- **No accounts:** simpler now, but adding ownership later means migrating data and revisiting every query.
- **Many-to-many users and entries**, as in the original schema: allows co-owned memories, but complicates editing, deletion, and privacy. A sharing table can be added later without changing who owns an entry.

## Consequences

- Every write must check that the account owns the entry. Reads follow [decision 0002](0002-public-by-default.md).
- A second person can join without a schema change.
