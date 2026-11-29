# 天顶雨 · ZenithRains

Personal essays, reading, and music notes by Ruiyi Zhang (`https://zenithrains.github.io/`).

## Stack

- **Astro** (pure static HTML/CSS; 0 KB audio/Notula JS on plain-text essays)
- **Notula (`notula@0.7.0`)** build-time standalone inline SVG engraving (`src/plugins/rehype-notula.mjs`) + on-demand **SplendidGrandPiano (`smplr`)** Web Audio playback (`src/scripts/notula-player.ts`)
- **Tufte sidenotes** auto-promoted from standard Markdown footnotes `[^id]` (`src/plugins/rehype-tufte-sidenotes.mjs`)
- **KaTeX** build-time math rendering (`remark-math` + `rehype-katex`)
- **Loosely coupled bilingual**: `/` (中文主目录) & `/en/` (English entrance)

## Writing with Obsidian

Open `src/content/posts/` directly as a standalone Obsidian vault. Standard Markdown footnotes `[^1]`, `$...$` math, and ```` ```notula ```` blocks render identically in Obsidian and on the blog.

```yaml
---
title: "文章标题"
subtitle: "可选副题"
date: 2026-11-29
lang: zh # or en
draft: false
---
```

Block-level ```` ```notula ```` scores include a subtle `▶ 试听` button by default (with optional `bpm=80 caption="..."` or `noplay` meta flags).

## Commands

```bash
npm run dev      # Local dev server
npm run build    # Static build to ./dist
npm run preview  # Preview built site
```
