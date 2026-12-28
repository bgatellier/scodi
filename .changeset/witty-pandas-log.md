---
"@scodi/cli": minor
"@scodi/api": minor
"@scodi/common": minor
---

The `--verbose` flag is replaced by a `--log` option accepting `verbose` or `normal` (default: `normal`). Use `--log verbose` (or `-l verbose`) to enable the debug logs previously enabled by `--verbose`. The `-v` short flag now displays the CLI version: it previously enabled verbose logging, and the version was displayed with `-V`.

API consumers must rename the `verbose` field of the analysis request body to `log`, with the same accepted values (`verbose`, `normal`). Package authors must pass a log level (`"verbose"` or `"normal"`) instead of a `verbose` boolean to the `Module` constructor and to the package's `initialize()` function.
