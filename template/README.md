# Starter Plugin

A minimal NarraLeaf Studio plugin: one blueprint node, registered on both the
studio and runtime targets from a single shared definition.

This directory is a complete repository. Copy it into a new repository of your
own to begin:

```bash
cp -r template ../yourname.your-plugin
cd ../yourname.your-plugin
git init
corepack enable && yarn install && yarn build
```

## Then change

1. **`manifest.json`** — `id` (`publisher.plugin-name`), `name`, `version`,
   `description`, `publisher`, and every type you contribute under
   `contributes`.
2. **`package.json`** — `name`, `version` (must match `manifest.json`),
   `description`, `license` and `keywords`.
3. **`src/nodes.ts`** — replace `PLUGIN_ID` and the node definition. Every
   contributed type must be prefixed with your plugin id *and* listed in
   `manifest.json`, or Studio throws at load.

See the [plugin documentation](https://narraleaf.com/docs/studio/plugin) for the
full API.

Drop `src/runtime.ts` and the `runtime` entry from `manifest.json` if your
plugin only adds editor tooling. Drop `src/main.ts` and the `studio` entry if it
only adds game behaviour.

## Files

| File                            | Purpose                                                            |
| ------------------------------- | ------------------------------------------------------------------ |
| `manifest.json`                 | What Studio reads at install time.                                 |
| `build.mjs`                     | Bundles each declared entry into `dist/`, host modules external.   |
| `scripts/package.mjs`           | Zips `dist/` into `.out/<id>-<version>.zip` for release.           |
| `.github/workflows/release.yml` | Pushing a `v<version>` tag builds the zip and publishes a release. |
| `src/main.ts`                   | Studio entry — runs in the editor, has an unload lifecycle.        |
| `src/runtime.ts`                | Runtime entry — runs in the game, no unload lifecycle.             |
| `src/nodes.ts`                  | Shared node definitions, so the two entries cannot drift.          |

Types come from the `narraleaf-studio` dev dependency, generated from Studio's
source — there is no declaration file to keep in sync by hand.

## Scripts

```bash
yarn build                   # bundle to dist/
yarn dev                     # same, unminified with sourcemaps
yarn typecheck               # tsc --noEmit
node scripts/package.mjs     # zip dist/ into .out/
```

## Testing in Studio

```bash
yarn build && node scripts/package.mjs
```

Unzip the archive from `.out/`, then in Studio open
**Launcher → Plugins → Install from folder** and select the unzipped folder.

## Publishing

1. Bump `version` in `manifest.json` and `package.json`, commit, and push a tag
   `v<version>`. The release workflow builds the zip and attaches it to a
   GitHub release.
2. To list the plugin in Studio's plugin store, register that zip with the
   NarraLeaf plugin registry — see its
   [contributing guide](https://github.com/NarraLeaf/Plugins/blob/master/CONTRIBUTING.md).
