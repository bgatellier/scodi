# @scodi/api

## 0.3.0

### Minor Changes

- 3927262: The `--verbose` flag is replaced by a `--log` option accepting `verbose` or `normal` (default: `normal`). Use `--log verbose` (or `-l verbose`) to enable the debug logs previously enabled by `--verbose`. The `-v` short flag now displays the CLI version: it previously enabled verbose logging, and the version was displayed with `-V`.
  
  API consumers must rename the `verbose` field of the analysis request body to `log`, with the same accepted values (`verbose`, `normal`). Package authors must pass a log level (`"verbose"` or `"normal"`) instead of a `verbose` boolean to the `Module` constructor and to the package's `initialize()` function.

### Patch Changes

- Updated dependencies [b9e8e08]
- Updated dependencies [b9e8e08]
- Updated dependencies [3927262]
  - @scodi/common@0.3.0
  - @scodi/cli@0.3.0

## 0.2.0

### Minor Changes

- 9772c5a: Initial release

### Patch Changes

- Updated dependencies [9772c5a]
  - @scodi/cli@0.2.0
  - @scodi/common@0.2.0
