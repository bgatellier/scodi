#!/usr/bin/env bash
# Publish the @scodi packages to the local verdaccio registry (e2e tests).
# Expects the registry to be up and healthy (see the registry:up moon task)
# and the packages to be built (see the registry:populate moon task deps).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

REGISTRY=http://localhost:4873
USER=e2e
PASSWORD=e2e

# pnpm publish requires an authenticated user: log in to get a token.
# The registry is ephemeral, so the token is fetched on every run.
TOKEN=$(curl --silent --fail --request PUT \
  --user "$USER:$PASSWORD" \
  --header 'Content-Type: application/json' \
  --data "{\"name\": \"$USER\", \"password\": \"$PASSWORD\"}" \
  "$REGISTRY/-/user/org.couchdb.user:$USER" \
  | node -e 'let data = ""; process.stdin.on("data", (chunk) => data += chunk).on("end", () => process.stdout.write(JSON.parse(data).token))')

# pnpm reads registry credentials from an .npmrc file, not from a token
# environment variable: write a temporary one and point pnpm at it.
NPMRC=$(mktemp)
trap 'rm -f "$NPMRC"' EXIT
printf '//localhost:4873/:_authToken=%s\n' "$TOKEN" > "$NPMRC"
export npm_config_userconfig="$NPMRC"
export NPM_CONFIG_USERCONFIG="$NPMRC"

# Publish every public package the registry does not know yet. pnpm has no
# equivalent of bun's --tolerate-republish: skipping the versions the
# registry already serves keeps reruns working and preserves the previously
# published tarballs. Provenance is not passable here: verdaccio cannot
# verify Sigstore attestations, it is only enabled for npmjs (see the
# Release workflow).
for manifest in packages/*/package.json; do
  dir=$(dirname "$manifest")
  info=$(node -e 'const p = require(process.argv[1]); if (!p.private) process.stdout.write(p.name + " " + p.version)' "./$manifest")
  [ -z "$info" ] && continue
  read -r name version <<< "$info"
  encoded=$(node -e 'process.stdout.write(process.argv[1].replace("/", "%2F"))' "$name")

  if curl --silent --fail --output /dev/null "$REGISTRY/$encoded/$version"; then
    echo "$name@$version already published, skipping"
    continue
  fi

  echo "Publishing $name@$version"
  (cd "$dir" && pnpm publish --registry "$REGISTRY" --no-git-checks --no-provenance)
done
