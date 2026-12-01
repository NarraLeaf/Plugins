<!-- Pull requests on this branch change the source of the community plugins and target `community`. Listing a release in the store is a separate pull request to `master`. -->

## What changed?

<!-- Plugin id and one or two sentences. -->

## Checklist

- [ ] `manifest.json` and `package.json` declare the same `version`
- [ ] `yarn.lock` is committed
- [ ] `yarn typecheck` and `yarn build` pass in the plugin directory
- [ ] `node scripts/validate.mjs` passes
- [ ] Every registered blueprint node / widget type is declared in `contributes`
- [ ] Installed and tested the packaged zip in Studio

## Permissions

<!-- Every entry in `permissions` and why it is needed; say which are new. Write "none" if empty. -->

none

## Compatibility

<!-- Does this remove or rename any contributed type, or remove a pin? Those require a major version bump. -->
