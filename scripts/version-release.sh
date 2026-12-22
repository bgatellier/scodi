#!/usr/bin/env bash
# Version packages and regenerate pnpm-lock.yaml in one step.
#
# Invoked by the Release workflow through the `script` input of
# changesets/action/version, which executes the command via @actions/exec
# WITHOUT a shell — hence this file instead of an inline `&&` chain.
#
# `changeset version` only rewrites package.json and CHANGELOG files. Without
# the install below, the release PR would bump workspace ranges (e.g.
# @scodi/cli workspace:^0.1.0 -> workspace:^0.2.0) while pnpm-lock.yaml keeps
# the old specifiers, and the next `pnpm install --frozen-lockfile` on main
# fails with ERR_PNPM_OUTDATED_LOCKFILE. The action commits every
# working-tree change into the release PR, so the regenerated lockfile is
# included automatically.
#
# --no-frozen-lockfile is required because CI defaults frozen-lockfile to true.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

pnpm exec changeset version
pnpm install --lockfile-only --no-frozen-lockfile
