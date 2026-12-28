# 0005: Sign in with GitHub

- Status: accepted, except that [0006](0006-one-journal-per-deployment.md) replaces accounts with a single owner
- Date: 2026-12-28

## Context

Atlas needs a login for authoring, and for reading your own hidden entries. It will only ever have a few accounts, and its author already uses GitHub.

## Decision

- People sign in with GitHub. Atlas stores no passwords.
- _Proposed:_ signing in never creates an account. Someone with access to the server adds each one with `npm run add-account`.
- Accounts are matched by GitHub's numeric user ID, because usernames can change hands.
- Atlas requests no scopes. It uses the GitHub token once, to learn who signed in, then discards it.
- Sessions last 90 days and are stored in SQLite, with only a hash of each session token.

## Alternatives

- **Username and password:** no outside dependency, but we would have to handle password storage, resets, and guessing attempts.
- **An auth library:** worthwhile for many providers, but more than one provider and a few accounts need.

## Consequences

- Anyone who wants an account needs a GitHub account. Another provider can be added later.
- Nobody can sign in while GitHub is down, but existing sessions keep working.
- Local development and production each need their own GitHub OAuth app, because each has its own callback URL.
