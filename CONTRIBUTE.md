# Contributing to autobahn-action

## Prerequisites

- Node.js 24 or newer
- pnpm 12.4.2
- Docker, for the Autobahn self-test job in `test.yml` and for running the
  action locally
- Nix, optional but recommended; `nix develop` provides Node, pnpm, and the
  formatters

On Linux, `.envrc` selects the glibc shell on glibc hosts and the musl shell on
musl hosts. The musl shell is limited to the cached Node and pnpm closure so a
musl host does not rebuild the toolchain. With direnv installed, run
`direnv allow` once.

## Setup

```sh
pnpm install
pnpm verify
```

`pnpm verify` runs linting, convention checks, the format check, the TypeScript
check, and the unit tests. `pnpm build` produces the committed
`dist/index.cjs` bundle with Rolldown 1.4.0. Rebuild and diff `dist/` before
review.
Maintainers can also dispatch the `Rebuild dist bundle` workflow from `main` for
a `dependabot/**` or `release/**` branch instead of rebuilding locally. The
workflow must be dispatched from `main`, and the run waits for `Bundle Rebuild`
approval before it builds. It runs `pnpm verify`, rebuilds `dist/index.cjs`, and
commits only that file as the Actions bot. It never targets `main`.

The Docker self-test runs in `.github/workflows/test.yml`; `test.yml` also
rebuilds the bundle and checks the committed copy.

## Commands

```sh
pnpm check                 # lint, conventions, format check
pnpm lint                  # Oxlint plus scripts/check-conventions.mjs
pnpm lint:fix              # safe Oxlint fixes
pnpm typecheck             # TypeScript check
pnpm test                  # node:test unit suite
pnpm build                 # Rolldown bundle to dist/index.cjs
pnpm verify                # check, typecheck, and tests
pnpm format                # Oxfmt write
pnpm format:check          # Oxfmt check
nix flake check            # Nix formatting, package, and version checks
pnpm hooks:run             # staged-file and repository hooks
sh scripts/check-agent-parity.sh
sh scripts/check-graphify-integrations.sh
```

## Branch and Commit Rules

- Branch from `main` and keep one logical change per pull request.
- Use the commit format in [.github/COMMIT_CONVENTION.md](.github/COMMIT_CONVENTION.md).
- Run the checks before pushing. Do not mark a pull request ready while a check
  is failing.
- Assign the pull request to its owner and apply at least one existing label.
- Do not force-push a branch after review has started. Add commits instead.
- Do not commit generated reports, `graphify-out/`, `node_modules/`, secrets,
  or local environment files.

## Code Rules

Read [AGENTS.md](AGENTS.md) and [CODING_CONVENTION.md](CODING_CONVENTION.md).
The short version:

- no emojis
- minimal comments that explain why
- 500-line maximum per source file
- separation of concerns
- functional programming, no classes or `this`
- named types, no `any`, no unchecked casts
- kebab-case filenames
- Oxlint and Oxfmt own lint and formatting

Do not weaken a lint rule, threshold, test, or workflow to make a change pass.

## Agent-Assisted Changes

Multi-part work follows `architect -> developer -> reviewer -> integrator`.
The reviewer is read-only. The integrator runs the final gates. See
[AGENT_DIRECTORY.md](AGENT_DIRECTORY.md).

## Documentation

Update the relevant document in the same pull request:

- `README.md` for consumer-facing behavior and examples
- `CODEBASE.md` for architecture and module boundaries
- `AGENTS.md` for rules that every agent must follow
- `CHANGELOG.md` for user-visible changes
- `SECURITY.md` for trust-boundary changes

## Reporting Problems

- Security issues: follow [SECURITY.md](SECURITY.md), never a public issue.
- Bugs and feature requests: use the issue templates.
- Pull requests: use the pull request template and include the commands you
  actually ran.
