# Create a new package

1. Choose a name for your package.

   If your package uses a third-party service (like _Google Lighthouse_ or _MySQL_), you may want to use this name so that other users can quickly identify what the package does.

   For the rest of this guide, we will use the fictive third-party service _Beat_, so our package name will be `Beat`.

2. Run `moon generate package` and answer the prompts. Besides the package name, select the package type:

   | Type | Role | Interface to implement |
   |------|------|------------------------|
   | `analysis` | Query a third-party service | `ModuleAnalysisInterface` |
   | `listener` | Process analysis reports | `ModuleListenerInterface` |
   | `listener:database` | Store reports and run database migrations | `ModuleListenerDatabaseInterface` |
   | `server` | Expose an HTTP API | `ModuleServerInterface` |

   The generator records this choice in the `scodi.type` field of the package.json file.

3. Update the following fields of the package.json file:
   - `description`
   - `license`
   - `contributors`

   Review the `scodi` metadata as well: `id`, `name`, `type`, and `service.name` identify the package to the CLI.

4. Declare the environment variables required by the package in `src/envSchema.ts`. The file must export a valibot schema named `envSchema`; the CLI loads its compiled version from `lib/envSchema.js` and validates the process environment against it. Use the `SCODI_` prefix for variable names.

   ```ts
   export const envSchema = v.object({
     SCODI_BEAT_API_URL: v.pipe(v.string(), v.url()),
   });
   ```

   An optional `.env.default` file can provide default values before validation. Delete `src/envSchema.ts` if the package requires no environment variable.

5. Run `moon sync projects` to register the package and update the TypeScript project references, then run `pnpm install` to link its workspace dependencies and update `pnpm-lock.yaml`.

6. Make sure everything is fine by building the package and running the _lint_ and _test_ steps:
   1. `moon run beat:build`
   2. `moon run :check` (lints the whole workspace, root-level task)
   3. `moon run beat:test`

The generated package builds and passes these checks. Implement the interface matching its `scodi.type` in `src/BeatModule.ts` to add the business logic. If you have difficulties, take a look at the existing packages for examples.
