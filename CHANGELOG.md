# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.4] - 2026-12-21

### Fixed

- Container runs now pass `PYPY_GC_NURSERY=4MB`. PyPy sizes its GC nursery from
  CPU cache, and large-cache 8 GiB GitHub runners grew past memory during the
  compression groups (exit 137); bounding the nursery keeps the suite within
  the runner.

### Notes

- Version 1.0.4 has no input, output, or policy changes.

## [1.0.3] - 2026-12-15

### Added

- Added the manual `Rebuild dist bundle` workflow through PR #26. It rebuilds
  `dist/index.cjs` on an allowlisted `dependabot/**` or `release/**` branch,
  runs in the `Bundle Rebuild` environment, verifies and builds without
  persisted credentials, guards against a moved branch, and commits only
  `dist/index.cjs` as `github-actions[bot]`.

### Changed

- Bumped eight dependencies through PR #27: `@oxlint/plugins` 1.97.0,
  `@types/node` 24.19.5, `lefthook` 2.3.2, `oxfmt` 0.82.0, `oxlint` 1.97.0,
  `rolldown` 1.5.0, `ws` 8.23.2, and `arktype` 3.0.6, with the committed bundle
  rebuilt by Rolldown 1.5.0.
- Removed the obsolete `ws@8.23.1` `minimumReleaseAgeExclude` entry from
  `pnpm-workspace.yaml`; no new exception was added.

### Notes

- Version 1.0.3 has no input, output, or policy changes.

## [1.0.2] - 2026-12-11

### Changed

- Bumped the toolchain through PR #23: `@oxlint/plugins` 1.96.0, `oxfmt` 0.81.0,
  `oxlint` 1.96.0, and `rolldown` 1.4.0, with the bundle rebuilt by Rolldown
  1.4.0.
- Bumped the report boundary decoder from ArkType 2.2.10 to 3.0.5 through PR
  #24. ArkType 3 inlines the schema, utility, and regex packages, so the
  committed bundle grows by about 400 KB, while the report schema, issue paths,
  and failure classification are unchanged.

### Notes

- Version 1.0.2 has no input, output, or policy changes.

## [1.0.1] - 2026-12-02

### Changed

- Artifact file enumeration now reads directory entry types instead of issuing
  one `lstat` per entry, with an `lstat` fallback when a filesystem reports an
  unknown entry type. Symbolic link rejection is unchanged.
- Bumped the development-only `@types/node` dependency from 24.19.2 to 24.19.4
  through PR #21.

### Notes

- Version 1.0.1 has no input, output, or policy changes.

## [1.0.0] - 2026-11-28

### Added

- Oxlint with the vendored anti-slop plugin, local no-emoji, no-enum, and
  no-OOP rules, and a 500-line module budget.
- Oxfmt formatting with semicolons, double quotes, trailing commas, and a
  100-column width.
- Repository convention checks for file size, kebab-case filenames, emoji,
  forbidden markers, and console output in shipped source.
- Curated skill library pinned in `skills-lock.json`, including TypeScript,
  functional programming, architecture, review, GitHub Actions, Nix, and
  anti-slop skills.
- Architect, developer, reviewer, and integrator definitions for OpenCode,
  Google Antigravity, Claude Code, and Codex.
- Graphify integrations for the same four clients, plus refresh and verification
  scripts.
- Nix flake with default glibc and musl development shells and direnv libc
  selection.
- GitHub issue templates, pull request template, code of conduct, commit
  convention, funding metadata, and Dependabot configuration.
- Agent parity checks, CODEOWNERS, and ADR 0001 recording the four-client
  decision.
- ADR 0002 recording the action runtime toolchain: `@actions/core` as the
  runner interface, direct `node:child_process`, `node:test`, the original
  esbuild bundle choice, and no `@actions/exec` or `@vercel/ncc`.
- `@actions/core` 3.0.1 and `@actions/artifact` 6.3.1 as runtime dependencies.
- Fast musl direnv startup: the musl shell keeps only the cached Node and
  pnpm closure and aligns its nixpkgs pin with the sibling ventiws flake.
- ADR 0003 defining automatic report upload, artifact naming, retention,
  outputs, GHES fallback, and failure behavior.
- ADR 0004 recording ArkType 2.2.10 as the report boundary decoder and
  superseding ADR 0002's earlier schema-library choice.
- ADR 0005 recording Rolldown 1.3.4 as the release bundle tool, superseding
  ADR 0002's esbuild choice with a smaller deterministic bundle.
- Runtime core: validated action inputs, canonical Autobahn case defaults,
  fuzzingclient configuration builder, Docker network and argument planning,
  and `typecheck`, `test`, and `verify` scripts.
- Report pipeline: ArkType-validated `servers/index.json` decoding, natural
  case ordering, failure classification under all three policies, and
  deterministic summary document and Markdown rendering.
- Action runtime: managed server lifecycle, WebSocket handshake readiness,
  timed suite execution with container cleanup, guarded report directory reset,
  JSON and Markdown persistence, step summary, annotations, and failure
  summaries.
- Automatic report artifact upload with skip handling for non-Actions runners,
  missing runtime configuration, and unsupported GitHub Enterprise Server hosts.
- Action contract in `action.yml` with every input, default, and output, the
  Node 24 entry point, and the committed `dist/index.cjs` Rolldown bundle.
- Rolldown 1.3.4 and `ws` 8.23.1 as development dependencies, plus a WebSocket
  echo server fixture for the self-test. Rolldown replaces esbuild for the
  release bundle.
- `test.yml` with unit, bundle, and Autobahn self-test jobs, the `Testing`
  environment, and a verification gate that fails on a failed or cancelled
  dependency, plus the `Linting` environment in `lint.yml`.
- Documentation for the implemented 1.0.0 release: consumer quick starts,
  inputs, outputs, case selection, networking, artifacts, permissions, the
  module layout, the CI pipeline, and the release shape.
- Version 1.0.0 release metadata: the package version, the Nix package and
  version check, and the changelog entry.

### Notes

- Version 1.0.0 is the first release. It is published from the commit that
  contains `dist/index.cjs` and passed `test.yml` on `main`. `v1.0.0` is the
  immutable release tag and `v1` is the moving major alias; these release notes
  are the `1.0.0` entry.

## [0.1.0] - 2026-11-28

### Added

- Initial repository scaffold.
