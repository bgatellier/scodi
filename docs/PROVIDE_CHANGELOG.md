# Provide a changelog

Your enhancements may require you to provide a list of changes and an increase in the package version number. _Scodi_ uses [Changesets](https://github.com/changesets/changesets) to manage this: each change is described in a *changeset* file, and version numbers are bumped automatically at release time.

## Check if a changelog is needed

```shell
pnpm exec changeset status
```

This lists the pending changesets and the version bumps they would produce at release time. If packages changed since `main` but no changeset exists at all, it fails with a warning (pass `--allowNoChanges` to opt out). Note that it does not detect partially covered changes: a changed package missing from the existing changesets goes unnoticed as long as at least one changeset exists.

## Add a changeset

Run the interactive command:

```shell
pnpm exec changeset
```

You will be asked, for each package that has changed:

* the type of version increment, following the [semver rules](https://semver.org/): `patch`, `minor` or `major`
* a description of the changes, written for end users as described below (it will be published in the package's `CHANGELOG.md`)

This creates a markdown file in `.changeset/`: include it in your pull request.

You can also write the file manually. It starts with a frontmatter block listing the packages and bump types, followed by the description:

```markdown
---
"@scodi/cli": minor
"@scodi/common": patch
---

Remove the `--verbose` flag and add a `--log` option accepting `verbose` or `normal`.
```

## Write the description for end users

The description is published in the package's `CHANGELOG.md`: it must be written from the point of view of someone who installs and uses the package, not someone who reads its code.

* Focus on scenario outcomes for the user ("Searching now supports wildcards") rather than implementation details ("Added regular expression support to the `SearchHelper` class").
* Ask yourself: how is this change relevant to a third-party developer? Could it break them? Does it fix an issue that annoyed them? Is it a new feature for them to try?

It must also follow the [Rush change log recommendations](https://rushjs.io/pages/best_practices/change_logs/):

* Start with a verb, in the present simple tense and imperative mood: `Add`, `Remove`, `Deprecate`, `Fix an issue with/where...`, `Improve`, `Update`, `Upgrade`, `Initial/Beta release of...`.
* Don't use the word "bug": use "issue" instead.
* Use backticks around class and property names, and the `()` suffix for function names, when referring to public API changes.
* When documenting a dependency upgrade, indicate the old and new versions.
* If the change fixes a GitHub issue, consider adding its URL in parentheses.
* Don't add a trailing period unless the entry has two or more sentences.
* Avoid shorthand and acronyms unless they are widely recognized, and check spelling and grammar: the changelog is part of the published documentation.

## Good to know

* All `@scodi/*` packages form a **fixed group** (see `.changeset/config.json`): they always share the same version number and are released together. You only need to list the packages you actually changed in the changeset.
* Packages listed in the `ignore` field of `.changeset/config.json` (`@config/tsdown`, `@config/vitest`, `@scodi/test`, `@types/greenit-analysis-cli`) are skipped by Changesets: do not add changesets for them. Note that `@scodi/docker` is private but not ignored: as a fixed-group member it is still versioned and tagged, just not published to npm.
* Never bump version numbers in `package.json` files or edit `CHANGELOG.md` files manually: this is done automatically at release time.

## What happens next

When your pull request is merged into `main`, the Release workflow (`.github/workflows/publish.yaml`) detects the pending changesets and opens a release PR that bumps the version numbers, updates the `CHANGELOG.md` files and regenerates `pnpm-lock.yaml`. Merging that release PR publishes the packages to npm.
