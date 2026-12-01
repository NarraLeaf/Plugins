# NarraLeaf Plugins —— community 分支

本仓库改为索引之前，在这里开发的社区插件的源码：

| 插件 | 目录 |
| ---- | ---- |
| `helloyork.nekolang-i18n` | [`plugins/helloyork.nekolang-i18n`](plugins/helloyork.nekolang-i18n) |
| `wangzixu.wakatime-plugin` | [`plugins/wangzixu.wakatime-plugin`](plugins/wangzixu.wakatime-plugin) |

Ren2Leaf Bridge（`mewbaka.ren2leaf-bridge`）自 0.4.0 起移至 [MewBaka/Ren2Leaf](https://github.com/MewBaka/Ren2Leaf/tree/main/plugin)，0.3.0 及以前的历史仍保留在这里。

索引本身 —— Studio 插件商店读取的内容 —— 在 [`master`](https://github.com/NarraLeaf/Plugins/tree/master) 分支。新插件不再加到这里：它们在作者自己的仓库中开发，并在 `master` 上登记（见那里的[贡献指南](https://github.com/NarraLeaf/Plugins/blob/master/CONTRIBUTING.zh-CN.md)）。

[English](README.md)

## 开发插件

每个插件各自解析依赖：

```bash
cd plugins/<plugin-id>
corepack enable && yarn install && yarn typecheck && yarn build
cd ../..
node scripts/validate.mjs <plugin-id>
node scripts/package-plugin.mjs <plugin-id>   # 构建并打包到 .out/
```

针对这些插件的 PR 提交到 `community`。

## 发布

1. 同时更新插件 `manifest.json` **和** `package.json` 中的 `version`，合并到 `community`。
2. 在 `community` 上打标签并推送 —— 推送才会发布：

   ```bash
   git tag <plugin-id>@<version>
   git push origin <plugin-id>@<version>
   ```

   [发布工作流](.github/workflows/release.yml)会构建 `<plugin-id>-<version>.zip` 并附加到本仓库的 Release 上。
3. 向 `master` 提交登记 PR，让新版本出现在商店中：

   ```bash
   git switch master
   node scripts/register.mjs https://github.com/NarraLeaf/Plugins/releases/download/<plugin-id>%40<version>/<plugin-id>-<version>.zip
   ```

## 许可证

工具采用 [MPL-2.0](LICENSE)。每个插件在各自的 `package.json` 中声明自己的许可证。
