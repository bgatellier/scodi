# Scodi Docker

Docker image distributing the Scodi CLI and its modules, built with [bun](https://bun.com/guides/ecosystem/docker).

The Scodi CLI discovers its modules from the dependencies of the `package.json`
located in its working directory. The image build therefore generates a host
`package.json` declaring `@scodi/cli` and the selected modules, then installs
them from a registry.

## Build

```sh
moon run scodi:build
```

Build arguments are passed to `docker build` after `--`:

```sh
# Select the embedded modules
moon run scodi:build -- --build-arg MODULES="greenit lighthouse"
```

| Argument   | Default                                              | Description                                      |
| ---------- | ---------------------------------------------------- | ------------------------------------------------ |
| `REGISTRY` | `https://registry.npmjs.org`                         | Registry the `@scodi/*` packages are installed from |
| `VERSION`  | `latest`                                             | Version or dist-tag of the `@scodi/*` packages   |
| `MODULES`  | `api greenit lighthouse mysql observatory ssllabs-server` | Space-separated module ids, mapped to `@scodi/<id>` |

## Run

```sh
docker run --rm scodi --help
```

Each embedded analysis module exposes a subcommand taking a JSON configuration
file, and the runtime configuration is read from a `.env` file in the working
directory (`/usr/scodis`). Mount them as volumes:

```sh
docker run --rm \
  -v "$PWD/.env:/usr/scodis/.env" \
  -v "$PWD/lighthouse.json:/usr/scodis/lighthouse.json" \
  scodi lighthouse --config lighthouse.json
```

## End-to-end tests

The e2e loop publishes the workspace packages on a local [verdaccio](https://verdaccio.org/)
registry, then builds the image against it. A MySQL database is provided for
the `@scodi/mysql` listener module.

```sh
# 1. Build the image against the local registry
#    (starts verdaccio, publishes the @scodi/* packages, builds scodi:e2e)
moon run scodi:build-e2e

# 2. Start the MySQL database
moon run db:up

# 3. Run a real analysis, results are stored in the database
echo '{"url": "https://example.com"}' > /tmp/lighthouse.json
docker run --rm \
  --add-host host.docker.internal:host-gateway \
  -e SCODI_MYSQL_DATABASE_URL=mysql://login:password@host.docker.internal:3306/scodis \
  -v /tmp/lighthouse.json:/usr/scodis/lighthouse.json \
  scodi:e2e lighthouse --config lighthouse.json

# 4. Check the stored report
docker exec scodi-mysql mysql -uroot -proot scodi -e "SELECT * FROM report;"

# Cleanup
moon run db:down
moon run registry:down
```

Notes:

- `scodi:build-e2e` uses `--no-cache`: the registry content is mutable and
  invisible to the build cache, the e2e must install what the registry
  currently serves.
- The verdaccio registry is ephemeral: its storage is dropped by
  `registry:down`. Republishing the same version requires wiping it first.
- The verdaccio credentials (e2e/e2e) are local to the machine: never reuse
  them elsewhere.
- `host.docker.internal` lets the containers reach the services published on
  the host (verdaccio on 4873, MySQL on 3306).
- Publishing reuses the packages' `publish` moon task (`.moon/tasks/all.yml`)
  with the registry URL overridden (`registry:populate`). The same task
  publishes to npmjs with `NPM_CONFIG_TOKEN` set, e.g. `moon run cli:publish`.
