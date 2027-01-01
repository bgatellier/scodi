# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183

# Distributes the Scodi CLI and its packages as a Docker image.
#
# The Scodi CLI discovers its packages from the dependencies of the package.json
# located in its current working directory. This image therefore generates a
# host package.json declaring the CLI and the selected packages, then installs
# them from a registry.

FROM node:22-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e

# pnpm, pinned to the exact version the repository uses (.prototools).
# The official pnpm image publishes exact, immutable version tags
# (https://pnpm.io/docker#tags): its standalone binary is copied into this
# image instead of being installed from the npm registry. The pnpm image does
# not bundle Node.js, so the base image keeps providing it.
# https://pnpm.io/docker#adding-pnpm-to-your-own-image
COPY --from=ghcr.io/pnpm/pnpm:12.31.0@sha256:e995993dd0438c025b50b4aa23206755956c391793a3ee3ad84afe34e843a881 /opt/pnpm /opt/pnpm
RUN for bin in pnpm pn pnpx pnx; do ln -s "/opt/pnpm/$bin" "/usr/local/bin/$bin"; done

# Registry the @scodi packages are installed from.
# Point it to a verdaccio instance for local tests.
ARG REGISTRY=https://registry.npmjs.org

# Version or dist-tag of the @scodi packages to install.
ARG VERSION=latest

# Space-separated ids of the packages to embed, mapped to @scodi/<id> packages.
ARG MODULES="api greenit lighthouse mysql observatory ssllabs-server"

# Chrome for Testing and its system dependencies, required by the packages
# embedding a browser (greenit, lighthouse). Installed with puppeteer's own
# CLI, which reads the dependency list shipped inside Chrome for Testing
# (deb.deps) and installs it with apt-get satisfy: that list is maintained by
# the Chrome team instead of here. --install-deps requires root and an
# up-to-date apt index (apt-get satisfy does not refresh it), hence this step
# runs before USER node and before the index is cleaned.
#
# PUPPETEER_VERSION must match the full "puppeteer" package resolved when
# installing the packages (24.43.1, transitively required by
# greenit-analysis-cli through ^24.9.0). The packages resolve the browser path
# at runtime with require('puppeteer').executablePath(), which derives it from
# that version, and the puppeteer postinstall skips its Chrome download when
# the same build is already present in PUPPETEER_CACHE_DIR. A mismatch is not
# fatal (the postinstall downloads its own Chrome) but embeds two browsers.
ARG PUPPETEER_VERSION=24.43.1

# Shared with the puppeteer postinstall (which runs as the node user during
# pnpm install) and with the runtime browser path resolution.
ENV PUPPETEER_CACHE_DIR=/home/node/.cache/puppeteer

# git fetches the greenit-analysis-cli GitHub dependency, and ca-certificates
# so that git can verify the GitHub TLS certificate (slim images do not ship
# them). PUPPETEER_SKIP_CHROME_HEADLESS_SHELL_DOWNLOAD also applies to the
# puppeteer postinstall that npx may run: only the full Chrome is used at
# runtime, chrome-headless-shell would be dead weight (~260MB).
RUN apt-get update && \
    apt-get -yq --no-install-recommends install \
    ca-certificates \
    git \
    && PUPPETEER_SKIP_CHROME_HEADLESS_SHELL_DOWNLOAD=true npx --yes puppeteer@$PUPPETEER_VERSION browsers install chrome --install-deps && \
    chown -R node:node /home/node/.cache && \
    rm -rf /root/.npm && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

# The CLI reads its host package.json and its .env file from the working directory.
# Everything runs as the node user so that the Chrome binary installed above
# is found at runtime.
WORKDIR /usr/scodis
RUN chown node:node /usr/scodis
USER node

# Generate the host package.json declaring the CLI and the selected packages,
# without installing anything yet: no lifecycle script runs at this stage.
RUN set -- "@scodi/cli@$VERSION"; \
    for id in $MODULES; do set -- "$@" "@scodi/$id@$VERSION"; done; \
    node -e 'const fs = require("fs"); const dependencies = {}; for (const spec of process.argv.slice(1)) { const at = spec.lastIndexOf("@"); dependencies[spec.slice(0, at)] = spec.slice(at + 1); } fs.writeFileSync("package.json", JSON.stringify({ name: "scodi-host", private: true, dependencies }, null, 2) + "\n");' "$@"

# Allow the lifecycle scripts that must run at install time: the puppeteer
# postinstall (skipped when Chrome is already in PUPPETEER_CACHE_DIR) and the
# greenit-analysis-cli postinstall that builds the CLI. pnpm blocks dependency
# build scripts by default (strictDepBuilds). https://pnpm.io/settings#allowbuilds
#
# A package name on its own never approves a git-hosted dependency: it must be
# approved by its repository URL, which also covers github: dependencies
# fetched as tarballs from codeload.github.com.
# https://pnpm.io/settings/build#allowbuilds
#
# blockExoticSubdeps is disabled because pnpm >= 11 blocks transitive
# dependencies from non-registry sources by default, and greenit-analysis-cli
# is a GitHub dependency of the published @scodi/greenit.
# https://pnpm.io/settings#blockexoticsubdeps
RUN printf 'allowBuilds:\n  puppeteer: true\n  "greenit-analysis-cli@git+https://github.com/cnumr/GreenIT-Analysis-cli.git": true\nblockExoticSubdeps: false\n' > pnpm-workspace.yaml

# Resolve and install the packages from the registry at build time.
# PUPPETEER_SKIP_CHROME_HEADLESS_SHELL_DOWNLOAD keeps the puppeteer postinstall
# from downloading chrome-headless-shell (~260MB): the packages resolve the
# browser path with require('puppeteer').executablePath(), which returns the
# default browser (full Chrome), already installed above.
RUN PUPPETEER_SKIP_CHROME_HEADLESS_SHELL_DOWNLOAD=true pnpm install --registry="$REGISTRY" --prod

ENTRYPOINT ["node", "/usr/scodis/node_modules/@scodi/cli/bin/scodi.js"]
