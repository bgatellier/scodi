#!/usr/bin/env bash
# Publish the @scodi packages to the local verdaccio registry (e2e tests),
# reusing the packages' publish moon task with a different registry URL.
# Expects the registry to be up and healthy (see the registry:up moon task).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/../.."

REGISTRY=http://localhost:4873
USER=e2e
PASSWORD=e2e

# bun publish requires an authenticated user: log in to get a token.
# The registry is ephemeral, so the token is fetched on every run.
TOKEN=$(curl --silent --fail --request PUT \
  --user "$USER:$PASSWORD" \
  --header 'Content-Type: application/json' \
  --data "{\"name\": \"$USER\", \"password\": \"$PASSWORD\"}" \
  "$REGISTRY/-/user/org.couchdb.user:$USER" \
  | node -e 'let data = ""; process.stdin.on("data", (chunk) => data += chunk).on("end", () => process.stdout.write(JSON.parse(data).token))')

# :publish targets the packages' publish tasks (the docker projects do not
# inherit it). --tolerate-republish keeps reruns working when the registry
# already knows the versions (it keeps the previously published tarballs).
NPM_CONFIG_TOKEN="$TOKEN" moon run :publish -- --registry "$REGISTRY" --tolerate-republish
