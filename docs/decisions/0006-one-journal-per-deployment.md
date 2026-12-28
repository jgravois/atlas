# 0006: One journal per deployment

- Status: accepted, except that [0007](0007-sign-in-with-a-password.md) replaces `OWNER_GITHUB_ID` with a password
- Date: 2026-12-28
- Supersedes: [0001](0001-support-multiple-accounts.md), and the accounts in [0005](0005-sign-in-with-github.md)

## Context

We planned for several accounts so that someone close to the author could keep a journal too. That adds ownership checks to every query, for a second person who may never arrive. Someone who wants a journal is better served by their own copy, with their own data.

## Decision

- Each deployment is one person's journal. The database doesn't model users.
- The owner is a setting: `OWNER_GITHUB_ID`. Only that GitHub account can sign in. It is the numeric ID, because usernames can change hands.
- Whatever differs between deployments is a setting, never a code change.
- Deploying to Fly.io takes a few documented commands, using the config in this repo.

## Alternatives

- **Several accounts in one deployment**, as in 0001: one site to run, but more code, and everyone depends on whoever runs it.
- **Let the first person to sign in become the owner:** nothing to configure, but a stranger could claim a new site first.

## Consequences

- Reads only need to know whether the owner is asking.
- Entry addresses no longer include a username: `/entries/1` instead of `/jgravois/1`.
- Everyone who deploys atlas needs their own Fly.io account and GitHub OAuth app, and handles their own updates and backups.
- Several authors sharing one journal would need a new decision and a migration.
