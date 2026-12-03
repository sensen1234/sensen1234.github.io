# sensen1234 的博客

**sensen1234** 的个人博客，基于 Astro 构建，界面沿用一套以 Infima 变量为底座的博客设计系统。

站点包含首页、博客列表与详情、归档、标签、作者页、全文搜索、RSS/Atom 与 404 页。

## 技术栈

- [Astro 5](https://astro.build/)（静态输出）
- `@astrojs/mdx` + Astro Content Collections
- `@astrojs/react` + React 19（MDX 示例交互按钮）
- `@astrojs/prism` + Astro 内置 Prism Markdown 模式（配合 `src/styles/prism-theme.css`）
- [astro-pagefind](https://github.com/shishkin/astro-pagefind) + [Pagefind](https://pagefind.app/)（构建期全文搜索索引）
- [astro-better-admonitions](https://www.npmjs.com/package/astro-better-admonitions)（提示框组件）
- [Infima 0.2.0-alpha.45](https://infima.dev/)（UI 变量与基础类）
- 自定义设计令牌，以及导航、页脚、按钮、正文、博客列表、作者、标签、归档样式

## 本地运行

要求 Node.js 18.20.8+、20.3+ 或 22+（推荐 22）。

```bash
npm install
npm run build    # 首次运行前生成 Pagefind 搜索索引到 dist/pagefind
npm run dev      # http://localhost:4321
```

> Pagefind 索引在 `astro build` 阶段生成。`astro dev` 会从已有的 `dist/pagefind/` 提供索引；若从未构建过，搜索会提示先运行 `npm run build`。开发时如需实时搜索，可先构建一次，或用 `npm run build && npm run preview`。

其他命令：

```bash
npm run check    # Astro/TypeScript 检查
npm run build    # 生成静态站点到 dist/
npm run preview  # 预览 dist/
```

## 目录结构

```text
.
├── astro.config.mjs
├── package.json
├── public/
│   ├── blog/                  # RSS/Atom 的 XSLT 与样式
│   └── img/                   # 头像、favicon、社交卡片
├── src/
│   ├── components/            # 导航、首页、作者、标签、搜索、提示框、React 示例按钮等
│   ├── content/blog/          # 博客文章（按 年/月-日 分目录）
│   ├── data/                  # 站点信息、作者、标签
│   ├── layouts/               # BaseLayout
│   ├── lib/                   # 日期、阅读时间、归档、标签、作者工具
│   ├── pages/
│   │   ├── blog/              # 列表、详情、归档、标签、作者、RSS/Atom
│   │   ├── search.astro       # 全部搜索结果页
│   │   └── 404.astro
│   ├── scripts/               # 主题、移动导航、Pagefind 搜索适配、代码增强
│   ├── styles/                # 设计令牌、基础样式、博客样式、Prism 主题
│   └── types/                 # 社区组件的类型声明
└── .github/workflows/deploy.yml
```

构建后 `dist/pagefind/` 由 Pagefind 生成，不提交到源码。

## 写一篇新博客

在 `src/content/blog/YYYY/M-D/index.md`（或 `.mdx`）新建文件：

```md
---
title: 文章标题
slug: my-post
date: 2026-01-01
authors: [sensen1234]
tags: [update]
description: 摘要
---

正文……
```

- 长文截断：在需要截断处放 `<div data-blog-truncate></div>`，并在 frontmatter 加 `truncate: true`。
- 作者与标签分别维护在 `src/data/authors.ts`、`src/data/tags.ts`。
- 站点名称、简介、导航、页脚与首页文案在 `src/data/site.ts`。
- 提示框在 MDX 中导入本地包装组件 `src/components/Admonition.astro`（内部使用 `astro-better-admonitions`，并输出统一的提示框类名）。
- 需要 React 交互时，在 MDX 中导入 React 组件并加 `client:load` 或 `client:visible`。

> 个人简介、联系方式与社交链接在 `src/data/site.ts` 中维护，可按需替换。
> 头像使用 GitHub 账号 `sensen1234` 的公开头像（本地副本 `public/img/avatar.jpg`）。

## 部署

`astro.config.mjs` 中的 `site` 为自定义域名 `https://mino.wiki`（apex 根域，站点位于根路径 `/`，不使用 `base`）。
域名同时由 `public/CNAME`（内容为 `mino.wiki`）声明，随构建产物一起发布到 GitHub Pages。

推送到 `main` 后，`.github/workflows/deploy.yml` 会执行：

1. `npm ci`
2. `npm run check`
3. `npm run build`（同时生成 Pagefind 索引）
4. 部署 `dist/` 到 GitHub Pages

若更换域名或部署到项目站点（`https://<user>.github.io/<repo>/`），需同时修改：

- `astro.config.mjs` 的 `site` 与 `base`
- `src/data/site.ts` 的 `url`
- `public/` 内的绝对资源路径
- 站内绝对链接（当前所有链接按根路径 `/` 编写；项目站点需统一加 `base` 前缀）
- feed / canonical；Pagefind 的运行时路径已使用 `import.meta.env.BASE_URL`，但 `astro-pagefind` 的开发中间件仍以 `/pagefind/` 提供索引，项目站点建议以 `npm run preview` 验证

## 主要依赖

| 包 | 版本 | 用途 |
| --- | --- | --- |
| `astro` | 5.18.2 | 静态站点框架 |
| `@astrojs/mdx` | 4.3.14 | MDX 内容集合 |
| `@astrojs/react` | 4.4.2 | 官方 React 集成（MDX 交互按钮） |
| `react` / `react-dom` | 19.3.1 | `@astrojs/react` 的 peer dependencies |
| `@astrojs/prism` | 3.3.0 | 官方 Prism 支持（配合 Markdown Prism 模式） |
| `@astrojs/rss` | 4.0.19 | RSS feed |
| `astro-pagefind` | 2.0.1 | Pagefind 搜索索引集成 |
| `astro-better-admonitions` | 0.3.0 | 提示框组件 |
| `infima` | 0.2.0-alpha.45 | UI 变量与基础类 |
| `marked` | 18.3.0 | Atom/RSS 正文 HTML 生成 |

## 设计说明

设计令牌、排版、按钮、导航、页脚、首页 Hero、终端窗口、主题切换、博客列表/详情/归档/标签/作者、提示框与正文排版均在本仓库内实现。

- `src/styles/tokens.css`：颜色、排版、间距、圆角、阴影、动效令牌
- `src/styles/theme/`：导航、页脚、文章正文
- `src/styles/blog.css`：博客列表、文章、归档、标签与作者页
- `src/styles/prism-theme.css`：代码高亮配色（浅色 / 深色两套）

