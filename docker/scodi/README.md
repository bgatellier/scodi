# Scodi Docker

Docker image distributing the Scodi CLI and its packages, built with [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/docker).

The Scodi CLI discovers its packages from the dependencies of the `package.json`
located in its working directory. The image build therefore generates a host
`package.json` declaring `@scodi/cli` and the selected packages, then installs
them from a registry.

## Build

```sh
moon run scodi:build
```

Builds the image from the workspace packages: they are published on a local
[verdaccio](https://verdaccio.org/) registry (`registry:populate`), then the
image installs them from it. This is the build run by CI (`moon ci :build`): it
checks that the current sources still produce a working image.

To build the image from a registry instead of the workspace packages (production
image, npmjs by default):

```sh
moon run scodi:build-production
```

Build arguments are passed to `docker build` after `--`:

```sh
# Select the embedded packages
moon run scodi:build-production -- --build-arg MODULES="greenit lighthouse"
```

| Argument   | Default                                              | Description                                      |
| ---------- | ---------------------------------------------------- | ------------------------------------------------ |
| `REGISTRY` | `https://registry.npmjs.org`                         | Registry the `@scodi/*` packages are installed from |
| `VERSION`  | `latest`                                             | Version or dist-tag of the `@scodi/*` packages   |
| `MODULES`  | `api greenit lighthouse mysql observatory ssllabs-server` | Space-separated package ids, mapped to `@scodi/<id>` |

## Run

```sh
docker run --rm scodi --help
```

Each embedded analysis package exposes a subcommand taking a JSON configuration
file, and the runtime configuration is read from a `.env` file in the working
directory (`/usr/scodis`). Mount them as volumes:

```sh
docker run --rm \
  -v "$PWD/.env:/usr/scodis/.env" \
  -v "$PWD/lighthouse.json:/usr/scodis/lighthouse.json" \
  scodi lighthouse --config lighthouse.json
```

## End-to-end tests

The e2e loop runs a real analysis with the image built from the workspace
packages (see `scodi:build` above). A MySQL database is provided for the
`@scodi/mysql` listener package.

```sh
# 1. Build the image from the workspace packages
#    (starts verdaccio, publishes the @scodi/* packages, builds scodi)
moon run scodi:build

# 2. Start the MySQL database
moon run db:up

# 3. Run a real analysis, results are stored in the database
echo '{"url": "https://example.com"}' > /tmp/lighthouse.json
docker run --rm \
  --add-host host.docker.internal:host-gateway \
  -e SCODI_MYSQL_DATABASE_URL=mysql://login:password@host.docker.internal:3306/scodis \
  -v /tmp/lighthouse.json:/usr/scodis/lighthouse.json \
  scodi lighthouse --config lighthouse.json

# 4. Check the stored report
docker exec scodi-mysql mysql -uroot -proot scodi -e "SELECT * FROM report;"

# Cleanup
moon run db:down
moon run registry:down
```

Notes:

- `scodi:build` uses `--no-cache`: the registry content is mutable and
  invisible to the build cache, the build must install what the registry
  currently serves.
- The verdaccio registry is ephemeral: its storage is dropped by
  `registry:down`. `publish.sh` skips the versions the registry already
  serves, so reruns work without wiping it; wipe the registry to force a
  republish.
- The verdaccio credentials (e2e/e2e) are local to the machine: never reuse
  them elsewhere.
- `host.docker.internal` lets the containers reach the services published on
  the host (verdaccio on 4873, MySQL on 3306).
- Publishing to verdaccio is done by `docker/registry/publish.sh` (`pnpm
  publish` per package, registry URL overridden). Publishing to npmjs reuses
  the packages' `publish` moon task (`.moon/tasks/typescript.yml`) with
  `--provenance`, e.g. `moon run cli:publish -- --provenance` (see the Release
  workflow).
