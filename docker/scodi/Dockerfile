# syntax=docker/dockerfile:1

# Distributes the Scodi CLI and its modules as a Docker image.
#
# The Scodi CLI discovers its modules from the dependencies of the package.json
# located in its current working directory. This image therefore generates a
# host package.json declaring the CLI and the selected modules, then installs
# them from a registry.
# https://bun.com/guides/ecosystem/docker

FROM oven/bun:1.4.4-slim

# Registry the @scodi packages are installed from.
# Point it to a verdaccio instance for e2e tests.
ARG REGISTRY=https://registry.npmjs.org

# Version or dist-tag of the @scodi packages to install.
ARG VERSION=latest

# Space-separated ids of the modules to embed, mapped to @scodi/<id> packages.
ARG MODULES="api greenit lighthouse mysql observatory ssllabs-server"

# Chrome dependencies, required by the modules embedding a browser (greenit, lighthouse).
# https://github.com/puppeteer/puppeteer/blob/main/docs/troubleshooting.md#chrome-doesnt-launch-on-linux
# Package names follow Debian 13 (trixie). Libraries already provided by the base
# image (libc6, libgcc-s1, libstdc++6, libuuid1) are omitted. libxshmfence1, libxss1
# and libxtst6 are kept although Chrome 148 does not link them directly: they can
# be dlopen'ed at runtime.
# git is required to fetch the greenit-analysis-cli GitHub dependency.
RUN apt-get update && \
    apt-get -yq --no-install-recommends install \
    git \
    libasound2t64 \
    libatk-bridge2.0-0t64 \
    libatk1.0-0t64 \
    libatspi2.0-0t64 \
    libcairo2 \
    libcups2t64 \
    libdbus-1-3 \
    libdrm2 \
    libexpat1 \
    libgbm1 \
    libglib2.0-0t64 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libx11-6 \
    libxcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxkbcommon0 \
    libxrandr2 \
    libxrender1 \
    libxshmfence1 \
    libxss1 \
    libxtst6 \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production

# The CLI reads its host package.json and its .env file from the working directory.
# Everything runs as the bun user so that the Chrome binary downloaded by the
# puppeteer postinstall script is found at runtime.
WORKDIR /usr/scodis
RUN chown bun:bun /usr/scodis
USER bun

# Generate the host package.json declaring the CLI and the selected modules,
# without installing anything yet: no lifecycle script runs at this stage.
RUN set -- "@scodi/cli@$VERSION"; \
    for id in $MODULES; do set -- "$@" "@scodi/$id@$VERSION"; done; \
    bun add --lockfile-only --registry="$REGISTRY" "$@"

# Trust the packages whose lifecycle scripts must run at install time.
# bun never trusts git dependencies by default (greenit-analysis-cli), and
# declaring trustedDependencies replaces bun's default allowlist, so puppeteer
# must be listed explicitly for its postinstall script to download the Chrome binary.
RUN bun pm pkg set 'trustedDependencies[0]=greenit-analysis-cli' 'trustedDependencies[1]=puppeteer'

# Resolve and install the packages from the registry at build time.
RUN bun install --registry="$REGISTRY" --production

ENTRYPOINT ["bun", "/usr/scodis/node_modules/@scodi/cli/bin/scodi.js"]
