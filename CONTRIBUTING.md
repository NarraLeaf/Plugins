# Contributing

This repository is the registry behind NarraLeaf Studio's plugin store. A plugin listed here is distributed under the NarraLeaf name, so every version is reviewed for behaviour and permissions, not just for whether it builds.

You do not need to be listed here to write a Studio plugin: Studio installs from any local folder. Registration is for plugins you want in the store.

[简体中文](CONTRIBUTING.zh-CN.md)

## What you need first

- **A public source repository** for the plugin. Copying [`template/`](template/) into a new repository gives you the build, packaging and a release workflow.
- **A release zip built from it**, at a stable `https` address — a GitHub release asset is ideal. With the template, pushing a tag `v<version>` produces one.

The zip must hold exactly one folder named after the plugin id, containing the built plugin and its `manifest.json` — the folder a user points **Install from folder** at.

No proposal issue is needed. Open the pull request; if the plugin does not belong in the store, the review will say so, and it costs you nothing you would not keep in your own repository anyway.

## Register a new plugin

1. Fork this repository and branch from `master`.
2. Run the registration script with your zip's address:

   ```bash
   node scripts/register.mjs https://github.com/you/your-plugin/releases/download/v1.0.0/you.your-plugin-1.0.0.zip \
     --license MIT --category blueprint
   ```

   It downloads the zip, copies its `manifest.json` (and icon, if declared) into `plugins/<id>/`, writes `plugins/<id>/plugin.json`, and regenerates `index.json`. The source repository defaults to the GitHub repository the zip is released from; pass `--repository <url>` otherwise.
3. Fill in the rest of `plugin.json` (see below), then check:

   ```bash
   node scripts/validate.mjs <id>          # offline checks
   node scripts/verify-packages.mjs <id>   # downloads the zip and compares
   node scripts/generate-index.mjs         # after editing plugin.json
   ```

4. Commit `plugins/<id>/` and `index.json`, and open a pull request against `master`. Fill in the template — in particular, **one reason per permission**.

## Update a plugin

Publish a new release with a new version from your repository, then:

```bash
node scripts/register.mjs <new-zip-url>
```

Everything else in `plugin.json` is kept. Commit and open a pull request as above. CI lists the permission changes against the registered version, and reviewers look hardest at anything an update adds.

**A published version never changes.** Once `<id>@<version>` is released here, CI refuses a different zip under the same version — bump it.

## `plugin.json`

| Key | Required | Meaning |
| --- | --- | --- |
| `repository` | yes | `https` address of the source repository. |
| `download` | yes | `https` address of the release zip for this version. |
| `license` | yes | SPDX identifier, e.g. `MIT`. |
| `categories` | yes | One or more of `blueprint`, `ui`, `assets`, `story`, `workflow`, `integration`, `theme`, `other`. |
| `keywords` | | Search terms for the store. |
| `homepage` | | `https` address of the plugin's page or documentation. |
| `studioVersion` | | Semver range of Studio versions the plugin runs on, e.g. `>=1.0.0`. Studio enforces it. |
| `locales` | | Localized store listing: `{ "zh-CN": { "name": "…", "description": "…" } }`. |

Name, description, publisher, contributions and permissions come from the manifest; they are not repeated here. The [schema](schema/registration.schema.json) gives editors completion.

## What CI checks

- `plugin.json` is valid, and the copied `manifest.json` passes a port of Studio's own manifest validator.
- The directory name equals the plugin id.
- The zip is one folder named after the id; `manifest.json` and the icon beside `plugin.json` are byte-for-byte the zip's; every file the manifest declares — entries, icon, agent guide, sidecar binaries with their digests — is in the zip.
- An icon, if declared, is `.png`, `.webp`, `.jpg` or `.jpeg`, square, 64–512 px, at most 512 KB.
- If the version is already published here, the zip is that very file.
- `index.json` is regenerated.

## Requirements for the plugin itself

- **Everything registered is declared.** Every blueprint node and widget type passed to a `register*` call must appear in `contributes` and be prefixed with your plugin id, or Studio throws at load.
- **Permissions are minimal.** Plugins are not sandboxed, so an approved permission is real trust. Filesystem and API permissions get the most scrutiny.
- **Host modules stay external.** Never bundle `react`, `react-dom`, or `narraleaf-studio/*`; the host supplies them through an import map. The template's `build.mjs` already handles this.

## Versioning

Semver, per plugin:

- **patch** — fixes with no change to node types, pins, or params.
- **minor** — new nodes, widgets, or optional pins.
- **major** — removing or renaming a contributed type, removing a pin, or changing what an existing node does to an existing graph.

Renaming or removing a contributed type breaks every saved graph that uses it. Studio marks such nodes as missing rather than silently dropping them, but the project still needs manual repair — treat it as a major change and say so in the pull request.

## Review and publishing

Maintainers merge to `master`. [`publish.yml`](.github/workflows/publish.yml) then downloads the zip, repeats the checks, and attaches it to this repository's `<id>@<version>` release, tagged at the merged commit; the GitCode mirror follows. `index.json` points only at these copies. If publishing fails, the job says why and can be re-run from **Actions → Publish**; it skips what is already published.

## For maintainers

- **Official plugins** are developed and reviewed in [NarraLeaf/Official-Plugins](https://github.com/NarraLeaf/Official-Plugins). Its release workflow opens the registration pull request here by itself — as the registry GitHub App when that is configured there, otherwise with a personal `REGISTRY_TOKEN` — and sets it to auto-merge: the required `Registry` check still compares the zip with the registration, and GitHub merges once it passes. With neither, run `register.mjs` with the new release's zip.
- **`master` is protected**: changes arrive only through pull requests, and the `Registry` check must pass before one can merge. Auto-merge is enabled for the repository, and merged branches are deleted.
- **Community plugins developed here before** live on the `community` branch. Pull requests for them target `community`; pushing a `<plugin-id>@<version>` tag there publishes the release in this repository, and a registration pull request to `master` lists it.

## Keeping the validator honest

`scripts/lib/plugins.mjs` contains a port of Studio's manifest validator (`src/shared/utils/pluginManifest.ts`), and `scripts/lib/image.mjs` a port of its icon rules (`src/shared/constants/pluginIcon.ts` plus `src/shared/utils/{pluginIcon,imageDimensions}.ts`). If Studio's validation rules change, update the ports in the same change — otherwise CI accepts manifests that Studio rejects at install, which is the worst possible failure mode for a registry. The copies in Official-Plugins and on the `community` branch only gate their own releases; this one is authoritative.

Run the tooling's own tests with `node --test scripts/lib/*.test.mjs`.
