# 0007: Sign in with a password

- Status: accepted
- Date: 2026-12-28
- Supersedes: [0005](0005-sign-in-with-github.md), and `OWNER_GITHUB_ID` in [0006](0006-one-journal-per-deployment.md)

## Context

GitHub sign-in means everyone who deploys atlas must register an OAuth app, and must have a GitHub account. Each deployment now has a single owner, so there is nobody to tell apart.

## Decision

- The owner signs in with a password and no username. It is a setting, `OWNER_PASSWORD`, with at least 12 characters.
- After 10 wrong passwords in 15 minutes, an address has to wait.
- Sessions last 90 days. Each is stored as a hash keyed with the password, so changing the password signs out every device.
- Passkeys are the likely next step. The password would then be how the owner adds the first passkey, and the way back in after losing a device.

## Alternatives

- **Passkeys right away:** nicer to use and can't be phished, but they still need a trusted first sign-in and a recovery method. The password provides both.
- **Store a password hash in the database:** allows changing the password in the app, but needs a setup step, and a reset for when it's forgotten. With a setting, the owner just sets a new one.

## Consequences

- Deploying needs one secret instead of three values from GitHub.
- Anyone who can read the deployment's settings can sign in. They could already read the database.
- Counts of wrong passwords are kept in memory, so they reset when the server restarts. A long password is the real protection.
