# @scodi/common

## 0.3.0

### Minor Changes

- b9e8e08: Analyses based on the Mozilla Observatory and SSL Labs APIs now fail with a clear error message when the API returns an unexpected response, instead of failing later with a confusing error or silently returning incorrect results.
- b9e8e08: GreenIT analyses now fail with a clear error message when the analysis report is malformed, instead of failing later with a confusing error. Report dates are also normalized to an ISO timestamp, so they are read unambiguously whatever the analysis language (previously, dates could be misinterpreted, e.g. day and month swapped in French).
- 3927262: The `--verbose` flag is replaced by a `--log` option accepting `verbose` or `normal` (default: `normal`). Use `--log verbose` (or `-l verbose`) to enable the debug logs previously enabled by `--verbose`. The `-v` short flag now displays the CLI version: it previously enabled verbose logging, and the version was displayed with `-V`.
  
  API consumers must rename the `verbose` field of the analysis request body to `log`, with the same accepted values (`verbose`, `normal`). Package authors must pass a log level (`"verbose"` or `"normal"`) instead of a `verbose` boolean to the `Module` constructor and to the package's `initialize()` function.

## 0.2.0

### Minor Changes

- 9772c5a: Initial release
