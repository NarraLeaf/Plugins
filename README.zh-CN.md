# NarraLeaf Plugins

[NarraLeaf Studio](https://github.com/NarraLeaf/NarraLeaf-Studio) 的插件索引：Studio 插件商店列出的内容，以及它安装的、经过审核的插件包。

本仓库不存放插件源码。每个插件都在作者自己的仓库中开发；这里只为每个插件在 [`plugins/`](plugins/) 下保存一份**登记**，以及由它生成的 [`index.json`](index.json)，Studio 从 `master` 读取这份索引。每个版本都要经过一次 PR 审核，合并后其 zip 会重新发布为本仓库的 Release —— Studio 只安装这份副本。

[English](README.md)

## 安装插件

在 Studio 中打开 **启动器 → 插件 → 商店** 直接安装。也可以手动安装：从本仓库的 [Release](https://github.com/NarraLeaf/Plugins/releases) 下载插件的 `.zip` 并解压，然后选择 **启动器 → 插件 → 从文件夹安装**，选中解压出的文件夹。

完整步骤见 **[安装插件](https://narraleaf.com/zh/docs/studio/plugin/install-plugin)**。

> **插件没有沙箱。** 插件以其 manifest 声明的权限运行，Studio 会在安装时向你确认。安装任何插件前都请先阅读 `permissions` 字段 —— 包括从这里安装的插件。

## 编写插件

把 [`template/`](template/) 复制到你自己的新仓库中 —— 它本身就是一个完整的仓库，自带发布工作流 —— 然后参考文档站点上的指南：

- **[编写插件](https://narraleaf.com/zh/docs/studio/plugin/create-first-plugin)** —— 从空文件夹到装进 Studio。
- **[API 参考](https://narraleaf.com/zh/docs/studio/plugin/api-reference)** —— studio 与 runtime 两侧的接口，逐个方法说明。
- **[插件概览](https://narraleaf.com/zh/docs/studio/plugin)** —— 两个入口目标，以及各部分如何配合。

## 把插件上架到商店

先在你的仓库中发布 Release zip，再到这里提交一个登记它的 PR：

```bash
node scripts/register.mjs <zip 地址> --license MIT --category blueprint
```

更新也是同样的流程：发布新的 Release，提交新的 PR。详见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)。

## 一个版本如何发布

1. **提交 PR。** CI 下载 zip，检查 `plugins/<id>/manifest.json` 和图标与包内的文件逐字节一致，用移植自 Studio 的校验器校验 manifest，并在任务摘要中列出与上一版本相比的权限变化。
2. **审核。** 维护者审阅插件的行为和权限，然后合并到 `master`。
3. **发布。** [`publish.yml`](.github/workflows/publish.yml) 重新下载 zip、重复上述检查，并把它附加到本仓库的 `<plugin-id>@<version>` Release 上。`index.json` 只指向这些副本，因此作者在审核后替换自己 Release 里的文件，不会影响任何人安装到的内容。
4. **镜像。** 仓库及其标签和 Release 会被复制到 [GitCode](https://gitcode.com/NarraLeaf/Plugins)，在访问不到 GitHub 的地区 Studio 从那里读取。

## 分支与相关仓库

| 位置 | 内容 |
| ---- | ---- |
| `master` | 索引本身。Studio 只读取这个分支，PR 也提交到这里。 |
| `community` | 本仓库改为索引之前，在这里开发的社区插件的源码。从这个分支打 `<plugin-id>@<version>` 标签发布。 |
| [NarraLeaf/Official-Plugins](https://github.com/NarraLeaf/Official-Plugins) | 官方 `narraleaf.*` 插件的源码。 |

## 许可证

本仓库的索引工具采用 [MPL-2.0](LICENSE)，与 NarraLeaf Studio 一致。**每个插件在各自的登记中声明自己的许可证**，依赖前请先确认。
