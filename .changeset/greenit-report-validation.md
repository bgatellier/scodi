---
"@scodi/common": minor
"@scodi/greenit": minor
---

GreenIT analyses now fail with a clear error message when the analysis report is malformed, instead of failing later with a confusing error. Report dates are also normalized to an ISO timestamp, so they are read unambiguously whatever the analysis language (previously, dates could be misinterpreted, e.g. day and month swapped in French).
