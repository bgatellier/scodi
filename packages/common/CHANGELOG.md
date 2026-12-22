# @scodi/common

## 0.3.0

### Minor Changes

- b9e8e08: Analyses based on the Mozilla Observatory and SSL Labs APIs now fail with a clear error message when the API returns an unexpected response, instead of failing later with a confusing error or silently returning incorrect results.
- b9e8e08: GreenIT analyses now fail with a clear error message when the analysis report is malformed, instead of failing later with a confusing error. Report dates are also normalized to an ISO timestamp, so they are read unambiguously whatever the analysis language (previously, dates could be misinterpreted, e.g. day and month swapped in French).

## 0.2.0

### Minor Changes

- 9772c5a: Initial release
