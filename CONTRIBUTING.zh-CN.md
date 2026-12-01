# 参与贡献

本仓库是 NarraLeaf Studio 插件商店背后的索引。在这里上架的插件以 NarraLeaf 的名义分发，因此每个版本都会审核其行为和权限，而不只是能否构建。

编写 Studio 插件并不需要在这里上架：Studio 可以从任意本地文件夹安装插件。登记只针对希望进入商店的插件。

[English](CONTRIBUTING.md)

## 事先准备

- **一个公开的源码仓库。** 把 [`template/`](template/) 复制到新仓库中，就有了构建、打包和发布工作流。
- **从该仓库构建出的 Release zip**，放在稳定的 `https` 地址上，GitHub Release 附件最合适。使用模板时，推送 `v<版本号>` 标签即可生成。

zip 内必须只有一个以插件 ID 命名的文件夹，其中包含构建产物和 `manifest.json` —— 也就是用户在 **从文件夹安装** 时选中的那个文件夹。

不需要先开 Issue 提案，直接提交 PR 即可。如果插件不适合进入商店，审核时会说明；你的代码本来就在自己的仓库里，不会白写。

## 登记新插件

1. fork 本仓库，从 `master` 拉分支。
2. 用 zip 地址运行登记脚本：

   ```bash
   node scripts/register.mjs https://github.com/you/your-plugin/releases/download/v1.0.0/you.your-plugin-1.0.0.zip \
     --license MIT --category blueprint
   ```

   脚本会下载 zip，把其中的 `manifest.json`（以及声明了的图标）复制到 `plugins/<id>/`，写出 `plugins/<id>/plugin.json`，并重新生成 `index.json`。源码仓库默认取 zip 所在的 GitHub 仓库；不是的话用 `--repository <地址>` 指定。
3. 补全 `plugin.json` 的其余字段（见下文），然后检查：

   ```bash
   node scripts/validate.mjs <id>          # 离线检查
   node scripts/verify-packages.mjs <id>   # 下载 zip 并比对
   node scripts/generate-index.mjs         # 修改 plugin.json 之后运行
   ```

4. 提交 `plugins/<id>/` 和 `index.json`，向 `master` 发起 PR。按模板填写，尤其是**每项权限各写一条理由**。

## 更新插件

在你的仓库中发布一个新版本的 Release，然后运行：

```bash
node scripts/register.mjs <新的 zip 地址>
```

`plugin.json` 的其余字段会保留。照上面的方式提交并发起 PR。CI 会列出与已登记版本相比的权限变化，审核时会重点看更新新增了什么。

**已发布的版本不能再改。** `<id>@<version>` 一旦在这里发布，CI 就会拒绝同一版本号下的不同 zip —— 请提升版本号。

## `plugin.json`

| 字段 | 必填 | 含义 |
| ---- | ---- | ---- |
| `repository` | 是 | 源码仓库的 `https` 地址。 |
| `download` | 是 | 本版本 Release zip 的 `https` 地址。 |
| `license` | 是 | SPDX 许可证标识，例如 `MIT`。 |
| `categories` | 是 | `blueprint`、`ui`、`assets`、`story`、`workflow`、`integration`、`theme`、`other` 中的一个或多个。 |
| `keywords` | | 商店搜索用的关键词。 |
| `homepage` | | 插件主页或文档的 `https` 地址。 |
| `studioVersion` | | 插件支持的 Studio 版本范围（semver），例如 `>=1.0.0`。Studio 会强制执行。 |
| `locales` | | 商店列表的本地化文本：`{ "zh-CN": { "name": "…", "description": "…" } }`。 |

名称、简介、发布者、贡献内容和权限都取自 manifest，这里不再重复。编辑器可以借助 [schema](schema/registration.schema.json) 补全。

## CI 检查的内容

- `plugin.json` 有效，复制来的 `manifest.json` 通过移植自 Studio 的 manifest 校验器。
- 目录名与插件 ID 一致。
- zip 内只有一个以 ID 命名的文件夹；`plugin.json` 旁边的 `manifest.json` 和图标与包内文件逐字节一致；manifest 声明的每个文件 —— 入口、图标、Agent 指南、附带二进制及其摘要 —— 都在包内。
- 如果声明了图标，必须是 `.png`、`.webp`、`.jpg` 或 `.jpeg`，正方形，64–512 像素，不超过 512 KB。
- 如果该版本已在这里发布，zip 必须就是当时发布的那个文件。
- `index.json` 已重新生成。

## 对插件本身的要求

- **注册的内容都要声明。** 传给 `register*` 的每个蓝图节点和界面组件类型都必须出现在 `contributes` 中，并以插件 ID 为前缀，否则 Studio 加载时会报错。
- **权限最小化。** 插件不在沙箱中运行，批准一项权限就是真正的信任。文件系统和 API 权限会被重点审查。
- **宿主模块保持外置。** 不要把 `react`、`react-dom` 或 `narraleaf-studio/*` 打包进去，宿主会通过 import map 提供它们。模板的 `build.mjs` 已经处理好了。

## 版本号

每个插件各自遵循 semver：

- **patch** —— 修复问题，不改动节点类型、引脚或参数。
- **minor** —— 新增节点、界面组件或可选引脚。
- **major** —— 移除或重命名贡献的类型、移除引脚，或改变已有节点对已有蓝图的行为。

重命名或移除贡献的类型会破坏所有用到它的已保存蓝图。Studio 会把这类节点标为缺失而不是悄悄丢弃，但项目仍需手动修复 —— 请按 major 变更处理，并在 PR 中说明。

## 审核与发布

维护者合并到 `master` 后，[`publish.yml`](.github/workflows/publish.yml) 会下载 zip、重复检查，并把它附加到本仓库的 `<id>@<version>` Release 上，标签打在合并后的提交上；随后同步到 GitCode 镜像。`index.json` 只指向这些副本。发布失败时，任务会说明原因，可以在 **Actions → Publish** 中重新运行，已发布的内容会被跳过。

## 维护者须知

- **官方插件**在 [NarraLeaf/Official-Plugins](https://github.com/NarraLeaf/Official-Plugins) 中开发和审核。它的发布工作流会自动到这里开登记 PR（配置了登记用的 GitHub App 时以该 App 身份，否则使用个人令牌 `REGISTRY_TOKEN`），并设为自动合并：必需的 `Registry` 检查照样比对 zip 与登记内容，通过后由 GitHub 自动合并。两者都没有配置时，用新 Release 的 zip 手动运行 `register.mjs`。
- **`master` 受保护**：改动只能通过 PR 进入，且必须通过 `Registry` 检查才能合并。仓库已开启自动合并，合并后的分支会自动删除。
- **之前在本仓库开发的社区插件**位于 `community` 分支。针对它们的 PR 提交到 `community`；在该分支推送 `<plugin-id>@<version>` 标签会在本仓库发布 Release，再向 `master` 提交登记 PR 即可上架。

## 保持校验器与 Studio 一致

`scripts/lib/plugins.mjs` 移植了 Studio 的 manifest 校验器（`src/shared/utils/pluginManifest.ts`），`scripts/lib/image.mjs` 移植了图标规则（`src/shared/constants/pluginIcon.ts` 以及 `src/shared/utils/{pluginIcon,imageDimensions}.ts`）。Studio 的校验规则改动时，请在同一次改动中同步这两份移植 —— 否则 CI 会放行 Studio 安装时拒绝的 manifest，这是索引最糟糕的失败方式。Official-Plugins 和 `community` 分支里的副本只把关各自的发布；以本仓库这份为准。

运行工具自身的测试：`node --test scripts/lib/*.test.mjs`。
