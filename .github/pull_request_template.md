<!--
Pull requests target `master`. See CONTRIBUTING.md (中文：CONTRIBUTING.zh-CN.md).
For a plugin whose source is on the `community` branch, open the source change against `community` instead.
-->

## Type of change

- [ ] Register a new plugin
- [ ] Update a registered plugin
- [ ] Registry tooling, template or docs

## Plugin

<!-- Skip for tooling changes. -->

- Plugin id:
- Version:
- Source repository:
- Release zip:

### What does it do?

<!-- One or two sentences. For an update, describe what changed since the registered version. -->

## Checklist

- [ ] `plugins/<id>/` and `index.json` were written by `node scripts/register.mjs <zip-url>` (or regenerated with `node scripts/generate-index.mjs` after editing `plugin.json`)
- [ ] `node scripts/validate.mjs <id>` and `node scripts/verify-packages.mjs <id>` pass
- [ ] The zip is built from the source repository at the tagged version
- [ ] Every registered blueprint node / widget type is declared in `contributes`
- [ ] Installed and tested the zip in Studio

## Permissions

<!--
List every entry in `permissions` and why it is needed. Write "none" if empty.
For an update, say which permissions are new. Plugins are not sandboxed, so an
approved permission is real trust - requests without a stated reason will be sent back.
-->

none

## Compatibility

<!--
For an update: does this remove or rename any contributed type, or remove a pin?
Those break saved graphs and require a major version bump.
-->
