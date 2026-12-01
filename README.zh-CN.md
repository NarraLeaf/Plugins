<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-transparent.png">
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-light.png">
  <img alt="NarraLeaf Project" src="https://raw.githubusercontent.com/NarraLeaf/.github/refs/heads/master/doc/banner-md-light.png">
</picture>

<h1 align="center">NarraLeaf Plugins</h1>

<h4 align="center">NarraLeaf Studio 插件注册表</h4>

<p align="center"><a href="https://www.narraleaf.com/zh/docs/studio/plugin">文档</a></p>

<p align="center"><a href="README.md">English</a> | 简体中文</p>

[NarraLeaf Studio](https://github.com/NarraLeaf/NarraLeaf-Studio) 的插件注册表：Studio 插件商店列出的内容，以及 Studio 安装的、经过审核的插件包

本仓库不存放插件源码。每个插件都在作者自己的仓库中开发；本仓库只在 [`plugins/`](plugins/) 下为每个插件保存一份**登记**，以及由登记生成的 [`index.json`](index.json)，Studio 从 `master` 读取该索引。每个版本都要经过一次 Pull Request 审核，合并后其 zip 会重新发布为本仓库的 Release，Studio 只安装这份副本

## 安装插件

在 Studio 中打开 **启动器 ▸ 插件 ▸ 商店** 直接安装。也可以手动安装：从本仓库的 [Release](https://github.com/NarraLeaf/Plugins/releases) 下载插件的 `.zip` 并解压，然后选择 **启动器 ▸ 插件 ▸ 从文件夹安装**，选中解压出的文件夹

完整步骤见 **[安装插件](https://narraleaf.com/zh/docs/studio/plugin/install-plugin)**

> **插件不在沙箱中运行**：插件以其 manifest 声明的权限运行，Studio 会在安装时请求确认。安装任何插件前，请先阅读 `permissions` 字段，从本仓库安装的插件也不例外

## 编写插件

将 [`template/`](template/) 复制到新建的仓库中（它本身就是一个完整的仓库，自带发布工作流），然后参考文档站点上的指南：

- **[制作插件](https://narraleaf.com/zh/docs/studio/plugin/create-first-plugin)**：从空文件夹到已安装的插件
- **[API 参考](https://narraleaf.com/zh/docs/studio/plugin/api-reference)**：studio 与 runtime 两类接口的逐个方法说明
- **[插件概览](https://narraleaf.com/zh/docs/studio/plugin)**：两个入口目标，以及各部分如何配合

## 将插件上架到商店

先在插件仓库中发布 Release zip，再到本仓库提交一个登记该插件的 Pull Request：

```bash
node scripts/register.mjs <zip-url> --license MIT --category blueprint
```

更新的流程相同：发布新的 Release，提交新的 Pull Request。详见 [CONTRIBUTING.zh-CN.md](CONTRIBUTING.zh-CN.md)

## 版本的发布流程

1. **提交 Pull Request**：CI 下载 zip，检查 `plugins/<id>/manifest.json` 与图标是否与包内的文件逐字节一致，使用移植自 Studio 的校验器校验 manifest，并在任务摘要中列出相对上一版本的权限变化
2. **审核**：维护者审阅插件的行为与权限，然后合并到 `master`
3. **发布**：[`publish.yml`](.github/workflows/publish.yml) 重新下载 zip、重复上述检查，并将其附加到本仓库的 `<plugin-id>@<version>` Release。`index.json` 只指向这些副本，因此作者在审核后替换自己 Release 中的文件，不会影响任何人安装的内容
4. **镜像**：本仓库及其标签和 Release 会同步到 [GitCode](https://gitcode.com/NarraLeaf/Plugins)，无法访问 GitHub 时 Studio 从该镜像读取

## 分支与相关仓库

| 位置 | 内容 |
| ---- | ---- |
| `master` | 注册表本身。Studio 只读取该分支，Pull Request 也以该分支为目标 |
| `community` | 本仓库改为注册表之前在此开发的社区插件源码。从该分支以 `<plugin-id>@<version>` 标签发布 |
| [NarraLeaf/Official-Plugins](https://github.com/NarraLeaf/Official-Plugins) | 官方 `narraleaf.*` 插件的源码 |

## 许可证

本仓库的注册表工具采用 [MPL-2.0](LICENSE)，与 NarraLeaf Studio 一致。**每个插件在各自的登记中声明自己的许可证**，依赖某个插件前请先确认
