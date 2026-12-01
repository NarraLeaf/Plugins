# NarraLeaf Plugins — community branch

Source of the community plugins that were developed in this repository before it became a registry:

| Plugin | Directory |
| ------ | --------- |
| `helloyork.nekolang-i18n` | [`plugins/helloyork.nekolang-i18n`](plugins/helloyork.nekolang-i18n) |
| `wangzixu.wakatime-plugin` | [`plugins/wangzixu.wakatime-plugin`](plugins/wangzixu.wakatime-plugin) |

Ren2Leaf Bridge (`mewbaka.ren2leaf-bridge`) moved to [MewBaka/Ren2Leaf](https://github.com/MewBaka/Ren2Leaf/tree/main/plugin) at 0.4.0; its history up to 0.3.0 stays here.

The registry itself — what Studio's plugin store reads — is the [`master`](https://github.com/NarraLeaf/Plugins/tree/master) branch. New plugins are not added here: they live in their authors' own repositories and are registered on `master` (see its [contributing guide](https://github.com/NarraLeaf/Plugins/blob/master/CONTRIBUTING.md)).

[简体中文](README.zh-CN.md)

## Working on a plugin

Each plugin resolves its own dependencies:

```bash
cd plugins/<plugin-id>
corepack enable && yarn install && yarn typecheck && yarn build
cd ../..
node scripts/validate.mjs <plugin-id>
node scripts/package-plugin.mjs <plugin-id>   # build + zip to .out/
```

Pull requests for these plugins target `community`.

## Releasing

1. Bump `version` in the plugin's `manifest.json` **and** `package.json`, and merge to `community`.
2. Tag on `community` and push the tag — the push is what publishes:

   ```bash
   git tag <plugin-id>@<version>
   git push origin <plugin-id>@<version>
   ```

   The [release workflow](.github/workflows/release.yml) builds and attaches `<plugin-id>-<version>.zip` to a release of this repository.
3. List the new version in the store with a registration pull request to `master`:

   ```bash
   git switch master
   node scripts/register.mjs https://github.com/NarraLeaf/Plugins/releases/download/<plugin-id>%40<version>/<plugin-id>-<version>.zip
   ```

## License

The tooling is [MPL-2.0](LICENSE). Each plugin declares its own license in its `package.json`.
