# AGENTS.md

Guidance for AI coding agents working in this repository. For general project
info see [README.md](README.md); for contribution workflow see
[CONTRIBUTING.md](CONTRIBUTING.md). Tool versions are defined in
[.prototools](.prototools) — do not hardcode them here.

**Scodi** is a modular CLI that centralizes web quality measurement services
(Lighthouse, GreenIT, Observatory, SSL Labs). TypeScript ESM monorepo, managed
with Moon, pnpm workspaces, Biome, Vitest, and Changesets.

## Repository Structure

```
scodi/
├── packages/
│   ├── @types/          # Type definitions for third-party services
│   ├── common/          # Shared: entities, logger, HTTP helpers, package interfaces, validation
│   ├── cli/             # Runner: command-line interface
│   ├── api/             # Runner: HTTP API
│   ├── greenit/         # Analysis: GreenIT Analysis
│   ├── lighthouse/      # Analysis: Google Lighthouse
│   ├── observatory/     # Analysis: Mozilla Observatory
│   ├── ssllabs-server/  # Analysis: Qualys SSL Labs Server
│   └── mysql/           # Listener: stores results in MySQL
├── config/vitest/       # Shared Vitest configuration (@config/vitest)
├── config/tsdown/       # Shared tsdown configuration (@config/tsdown)
├── docker/              # db, registry, scodi images
├── docs/                # Setup, package creation guides
├── templates/           # Templates for `moon generate package`
├── test/                # End-to-end testing environment
└── scripts/             # Release scripting
```

### Dependency Graph

- `common` has no internal dependencies.
- `cli` → `common`
- `api` → `common`, `cli`
- Each analysis/listener package (`greenit`, `lighthouse`, `observatory`,
  `ssllabs-server`, `mysql`) → `common`, `cli`

Package roles: **Runner** starts an analysis (`cli`, `api`); **Analysis**
queries a third-party service; **Listener** processes results (`mysql`).
Changing `common`'s exported interfaces (package interfaces, config types,
report entities) affects every other package.

## Commands

Run from the repository root. Task definitions live in
[.moon/tasks/package.yml](.moon/tasks/package.yml) (package tasks) and
[moon.yml](moon.yml) (root-level tasks).

| Command | Action |
|---------|--------|
| `moon run :build` | Build all packages (outputs to `lib/`) |
| `moon run <pkg>:build` | Build one package |
| `moon run :check` | Biome lint + format check |
| `moon run :compile` | Type-check without emitting |
| `moon run :deadcode` | Knip dead code check (unused files, exports, dependencies); config in `knip.jsonc` |
| `moon run :test` | Run all tests |
| `moon run <pkg>:test` | Run one package's tests |
| `moon run <pkg>:test -- <file>` | Run a single test file (args pass through to `vitest run`) |
| `moon run :coverage` | Tests with coverage |
| `moon sync projects` | Re-sync after adding/removing packages |

Pre-commit hooks (configured in `.moon/workspace.yml`) run Biome with
`--write` on staged files.

## Conventions

- All code, comments, and docs in English. ESM (`"type": "module"`).
- Dependencies: use `catalog:` for external packages (versions centralized in
  `pnpm-workspace.yaml`), `workspace:*`/`workspace:^` for internal ones.
- Environment variables use the `SCODI_` prefix and are declared and validated
  with valibot in each package's `src/envSchema.ts` (e.g.
  `SCODI_MYSQL_DATABASE_URL`, `SCODI_OBSERVATORY_API_URL`). Follow this
  pattern when adding new ones.
- TypeScript: base config in `tsconfig.options.json`; packages use project
  references; build via `tsconfig.build.json`.

### Package Structure

```
packages/<name>/
├── src/           # Source code
├── tests/         # Vitest tests (.test.ts)
├── lib/           # Build output (generated, gitignored)
├── moon.yml       # Moon project configuration
├── package.json
├── tsconfig.json  # Extends root config
├── tsconfig.build.json
├── tsdown.config.ts # Re-exports @config/tsdown
└── vitest.config.ts
```

### moon.yml Template

```yaml
language: typescript
project:
  description: Brief description of the package
  title: Display Name
stack: backend
tags:
  - package
  - publishable  # Only if the package is published to npm
layer: application  # or "tool" for CLI/runner packages
```

## CI (GitHub Actions, `.github/workflows/`)

| Workflow | Trigger | What it runs |
|----------|---------|--------------|
| `code-quality.yaml` | Pull requests | `moon ci :check`, `moon ci :compile`, `moon ci :deadcode`, and `moon ci :build --downstream none` |
| `test.yaml` | Pull requests | Tests on a Node 22/24/25 matrix |
| `analysis.yaml` | PRs, pushes to `main` | Coverage and SonarCloud analysis for affected publishable packages |
| `publish.yaml` | Pushes to `main` | Release PRs and npm publishing |

**Warning:** `publish.yaml` uses npm trusted publishing (OIDC). Each published
package declares this exact workflow filename as its trusted publisher.
Renaming or moving the file breaks releases for every package.

## Creating a Package

```shell
moon generate package   # then update package.json and src/envSchema.ts if needed
moon sync projects
pnpm install
moon run <pkg>:build && moon run :check && moon run <pkg>:test
```

See [docs/CREATE_NEW_PACKAGE.md](docs/CREATE_NEW_PACKAGE.md) for the full guide.

## Versioning

Uses Changesets; the `@scodi/*` packages listed under `fixed` in
`.changeset/config.json` share the same version. `@scodi/test` is excluded.
When your changes require a version bump, run
`pnpm exec changeset` and commit the generated file in `.changeset/`.
Never hand-edit version numbers or `CHANGELOG.md` files. See
[docs/PROVIDE_CHANGELOG.md](docs/PROVIDE_CHANGELOG.md).
