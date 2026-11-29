# 天顶雨 · ZenithRains

张睿溢的个人博客源码，托管于 <https://zenithrains.github.io/>。

本仓库只放随笔、读书与音乐札记。学术简历与论文见[学术主页](https://sites.google.com/view/ruiyizhang/)，乐谱排版引擎见 [Notula](https://zenithrains.github.io/notula/)。

## 目录结构

- `src/content/posts/`：全部文章（可直接作为独立 Obsidian Vault 打开写作）
- `src/plugins/remark-notula.mjs`：构建期将 `notula` 乐谱编译为内联 SVG
- `src/plugins/rehype-tufte-sidenotes.mjs`：将标准 Markdown 脚注转为 Tufte 边注
- `src/scripts/notula-player.ts`：按需加载的 `notula/audio` + `smplr` 大钢琴试听脚本
- `src/styles/tokens.css`：纸墨色板、字号与亮/暗模式变量（包括演奏高亮色 `--notula-active`）
- `public/files/`：对外保留的静态文件（见下方备忘）

## 写作方式

在 `src/content/posts/` 下新建 `.md` 文件即可。文章首页按年份倒序排列，不做标签分类。

```yaml
---
title: "文章标题"
subtitle: "可选副题（例如日期与地点）"
date: 2026-11-29
lang: zh              # zh 或 en
translationKey: ""    # 可选：中英两版填相同值时会自动互链
summary: ""           # 可选：用于 RSS 与页面描述
draft: false          # true 时不发布
---
```

采用松耦合双语：`/` 为中文主目录，`/en/` 为英文入口。不需要每篇文章都写双语；单语文章在另一语言目录中会附带极淡的 `EN` 或 `中文` 标记。

## 边注、公式与乐谱

文章写法与 Obsidian 保持一致，不需要自定义短代码：

- **边注**：使用标准 Markdown 脚注 `[^1]`，宽屏（≥ 1120px）自动排布在右侧边栏，窄屏与移动端点击上标就地展开。
- **公式**：行内 `$...$`、行间 `$$...$$`，构建期由 KaTeX 静态渲染；仅在文章包含公式时加载 KaTeX 样式，过长公式支持局部横向滚动。
- **乐谱**：纯文字文章不加载任何乐谱或音频脚本。含乐谱的文章支持以下写法：
  - 块级谱例：```` ```notula ````，默认按 `maxWidth=56` 多行折行，右下角附 `▶ 试听`（首次点击时按需加载 `SplendidGrandPiano` 采样，离线时回退内置音色）。
  - 常用参数（写在围栏首行）：
    - `view=panorama` 或 `pano`：单行横向长卷，播放时高亮当前音符并自动平滑跟随滚动
    - `bpm=104`：指定速度
    - `caption="图注文字"`：谱例说明
    - `maxWidth=60`：自定义折行宽度（单位为五线谱间 `sp`）
    - `noplay`：关闭试听按钮（用于纯图解）
  - 行内谱例：单符号用 `` `notula:\note 2.` ``，短谱用 `` `notula-compact:...` ``，不带试听按钮。

## 静态文件备忘

- `public/files/euler-e65-latin-working-draft.pdf` 被学术主页直接链接，更新前不要删除或改路径。
- 文章如需插图，请将图片存放在 `public/images/` 并使用站内路径引用，不要使用带时效签名的 Notion 外链。

## 本地预览与发布

```bash
npm install
npm run dev       # 本地开发预览
npm run build     # 静态构建至 dist/
npm run preview   # 预览构建产物
```

推送到 `main` 后，`.github/workflows/deploy.yml` 会自动构建并部署到 GitHub Pages。
