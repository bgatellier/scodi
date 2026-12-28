# @scodi/greenit

## 0.3.0

### Minor Changes

- b9e8e08: GreenIT analyses now fail with a clear error message when the analysis report is malformed, instead of failing later with a confusing error. Report dates are also normalized to an ISO timestamp, so they are read unambiguously whatever the analysis language (previously, dates could be misinterpreted, e.g. day and month swapped in French).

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
