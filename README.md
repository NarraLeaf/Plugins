<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-transparent.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-light.png">
  <img alt="NarraLeaf Project" src="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-light.png">
</picture>

<h1 align="center">NarraLeaf Plugins</h1>

<h4 align="center">The plugin registry for NarraLeaf Studio</h4>

<p align="center"><a href="https://www.narraleaf.com/docs/studio/plugin">Documentation</a></p>

<p align="center">English | <a href="README.zh-CN.md">简体中文</a></p>

The plugin registry for [NarraLeaf Studio](https://github.com/NarraLeaf/NarraLeaf-Studio): what Studio's plugin store lists, and the reviewed packages it installs.

This repository holds no plugin source. Every plugin lives in its author's own repository; what lives here is a **registration** per plugin under [`plugins/`](plugins/) and the generated [`index.json`](index.json) that Studio reads from `master`. Each version is reviewed in a pull request, and on merge its zip is republished as a release of this repository — the only copy Studio installs.

## Install a plugin

Open **Launcher → Plugins → Store** in Studio and install from there. To install by hand, download the plugin's `.zip` from this repository's [releases](https://github.com/NarraLeaf/Plugins/releases), unzip it, then choose **Launcher → Plugins → Install from folder** and select the folder.

Full walkthrough: **[Install a plugin](https://narraleaf.com/docs/studio/plugin/install-plugin)**.

> **Plugins are not sandboxed.** A plugin runs with the privileges its manifest declares, and Studio prompts you for them at install time. Read the `permissions` field before installing anything — including from here.

## Write a plugin

Copy [`template/`](template/) into a new repository of your own — it is a complete one, with a release workflow — then follow the guides on the documentation site:

- **[Make a plugin](https://narraleaf.com/docs/studio/plugin/create-first-plugin)** — from an empty folder to an installed plugin.
- **[API reference](https://narraleaf.com/docs/studio/plugin/api-reference)** — the studio and runtime surfaces, method by method.
- **[Plugin overview](https://narraleaf.com/docs/studio/plugin)** — the two entry targets and how the pieces fit.

## List a plugin in the store

Publish a release zip from your repository, then open a pull request here that registers it:

```bash
node scripts/register.mjs <zip-url> --license MIT --category blueprint
```

Updates are the same: a new release, a new pull request. Full details in [CONTRIBUTING.md](CONTRIBUTING.md).

## How a version gets published

1. **Pull request.** CI downloads the zip, checks that `plugins/<id>/manifest.json` and the icon are byte-for-byte the ones inside it, validates the manifest against a port of Studio's own validator, and lists the permission changes against the previous version in the job summary.
2. **Review.** A maintainer reads the plugin's behaviour and permissions and merges to `master`.
3. **Publish.** [`publish.yml`](.github/workflows/publish.yml) downloads the zip again, repeats the checks, and attaches it to a `<plugin-id>@<version>` release of this repository. `index.json` points only at these copies, so an author replacing their own release asset after review changes nothing anyone installs.
4. **Mirror.** The repository, its tags and releases are copied to [GitCode](https://gitcode.com/NarraLeaf/Plugins), which Studio reads where GitHub is out of reach.

## Branches and related repositories

| Where | What |
| ----- | ---- |
| `master` | The registry. The only branch Studio reads; pull requests target it. |
| `community` | Source of the community plugins that were developed in this repository before it became a registry. Released from that branch with `<plugin-id>@<version>` tags. |
| [NarraLeaf/Official-Plugins](https://github.com/NarraLeaf/Official-Plugins) | Source of the official `narraleaf.*` plugins. |

## License

The registry tooling is [MPL-2.0](LICENSE), matching NarraLeaf Studio. **Each plugin declares its own license** in its registration; check the plugin before you depend on it.
