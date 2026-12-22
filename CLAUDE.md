@AGENTS.md

# Rules of this fork

This repository is a fork of [Hermes Agent](https://github.com/NousResearch/hermes-agent). Upstream
owns `AGENTS.md`; the rules below apply on top of it and win where the two conflict.

## Hard rule: no build or run in a desktop clone

A desktop clone is for reading, editing, merging and tagging only. Run no `scripts/install.sh`, no
`setup-hermes.sh`, no Python, no `pnpm` or `npm` install or build, no `vite dev`, and no tests in it.
Build and check a change on a disposable test VM, with the `test:*` tasks of the owner's deployment
repository.

## Branches and releases

- `main` = an upstream release tag plus our commits.
- Take a new upstream release only through the skill `hermes-upgrade` of the deployment repository. It
  merges the upstream tag into a branch `upgrade/<tag>` and tests and tags it there. `main` moves to it,
  fast-forward, when the owner agrees to the update.
- Merge only, never rebase or force-push `main`: the downgrade check of the deployment needs every
  installed commit to stay an ancestor of the next one.
- Never use GitHub's "Sync fork" button: it merges upstream `main`, not a release tag.
- Tag a release of the fork with an annotated tag, `git tag -a <upstream tag>-pa.<n>`, for example
  `v0.23.1-pa.1`, and push the tag. A release with a new upstream version is tagged on
  `upgrade/<tag>`, a change of our own on `main`.
- Keep our diff small and in few files, so that each merge stays cheap.
