---
"@scodi/api": minor
"@scodi/cli": minor
"@scodi/common": minor
"@scodi/greenit": minor
"@scodi/lighthouse": minor
"@scodi/mysql": minor
"@scodi/observatory": minor
"@scodi/ssllabs-server": minor
---

Improve install size and speed by shipping each package as a single JavaScript file instead of one file per source file. The CLI itself is unchanged: same commands, same analyses, same results.

Remove the TypeScript type declarations from the published packages. If you import `@scodi/*` from your own TypeScript code (for example, to write a custom analysis module), you no longer get type information from them; running the CLI is unaffected.
