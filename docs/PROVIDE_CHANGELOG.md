# Provide a changelog

Your enhancements may require to provide a list of changes and an increase in the package version number. _Scodi_ uses [Changesets](https://github.com/changesets/changesets) to manage this: each change is described in a *changeset* file, and version numbers are bumped automatically at release time.

## Check if a changelog is needed

```shell
pnpm exec changeset status
```

This compares your branch against `main` and lists the packages that have changed but have no changeset yet.

## Add a changeset

Run the interactive command:

```shell
pnpm exec changeset
```

You will be asked, for each package that has changed:

* the type of version increment, following the [semver rules](https://semver.org/): `patch`, `minor` or `major`
* a description of the changes, written for end users (it will be published in the package's `CHANGELOG.md`)

This creates a markdown file in `.changeset/`: include it in your pull request.

You can also write the file manually. It starts with a frontmatter block listing the packages and bump types, followed by the description:

```markdown
---
"@scodi/cli": minor
"@scodi/common": patch
---

The `--verbose` flag is replaced by a `--log` option accepting `verbose` or `normal`.
```

## Good to know

* All `@scodi/*` packages form a **fixed group** (see `.changeset/config.json`): they always share the same version number and are released together. You only need to list the packages you actually changed in the changeset.
* Private packages (`@config/vitest`, `@scodi/test`, `@types/greenit-analysis-cli`) are ignored: do not add changesets for them.
* Never bump version numbers in `package.json` files or edit `CHANGELOG.md` files manually: this is done automatically at release time.

## What happens next

When your pull request is merged into `main`, the Release workflow (`.github/workflows/publish.yaml`) detects the pending changesets and opens a release PR that bumps the version numbers, updates the `CHANGELOG.md` files and regenerates `pnpm-lock.yaml`. Merging that release PR publishes the packages to npm.
