import { visit } from 'unist-util-visit';
import { renderToString, compileMicro } from 'notula';

function escapeAttr(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/**
 * Parse simple key=value or bare flag options from a fenced code meta string.
 * Examples:
 *   ```notula bpm=104 caption="d 小调 20 小节"
 *   ```notula maxWidth=60
 *   ```notula noplay nowrap
 */
function parseMeta(meta = '') {
  const opts = {
    bpm: 84,
    noplay: false,
    caption: '',
    mode: 'display',
    maxWidth: 56,
    panorama: false,
  };
  if (!meta) return opts;

  const capMatch = meta.match(/caption=(?:"([^"]*)"|'([^']*)')/);
  if (capMatch) {
    opts.caption = capMatch[1] ?? capMatch[2] ?? '';
    meta = meta.replace(capMatch[0], '');
  }

  for (const token of meta.trim().split(/\s+/).filter(Boolean)) {
    if (token === 'noplay' || token === 'silent' || token === 'audio=off') {
      opts.noplay = true;
    } else if (
      token === 'pano' ||
      token === 'panorama' ||
      token === 'view=panorama' ||
      token === 'nowrap'
    ) {
      opts.panorama = true;
      opts.maxWidth = undefined;
    } else if (token === 'compact' || token === 'micro' || token === 'display') {
      opts.mode = token;
    } else if (token.startsWith('bpm=')) {
      const n = Number(token.slice(4));
      if (Number.isFinite(n) && n > 20 && n < 300) opts.bpm = n;
    } else if (token.startsWith('maxWidth=')) {
      const n = Number(token.slice(9));
      if (Number.isFinite(n) && n >= 20 && n <= 200) opts.maxWidth = n;
    }
  }
  return opts;
}

/**
 * Remark plugin (runs BEFORE Shiki so ```notula blocks are never mis-highlighted):
 * 1) Compiles ```notula fenced blocks into standalone inline SVG figures
 *    with a subtle "▶ 试听" button by default (unless `noplay` / `silent`).
 * 2) Compiles inline `notula:...` and `notula-compact:...` code spans into
 *    inline standalone SVGs with no play button.
 */
export default function remarkNotula() {
  return (tree) => {
    // 1. Block-level ```notula fences
    visit(tree, 'code', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;
      if (node.lang !== 'notula') return;

      const rawSource = (node.value || '').trim();
      if (!rawSource) return;

      const opts = parseMeta(node.meta || '');
      let svg;
      try {
        svg = renderToString(rawSource, {
          standalone: true,
          mode: opts.mode,
          ...(opts.maxWidth ? { maxWidth: opts.maxWidth } : {}),
        });
      } catch (err) {
        console.warn('[remark-notula] Failed to render block:', err);
        return;
      }

      const dataAttrs = opts.noplay
        ? ''
        : ` data-notula-source="${escapeAttr(rawSource)}" data-bpm="${opts.bpm}"`;

      const captionText = opts.caption
        ? `<span class="notula-caption-text">${escapeHtml(opts.caption)}</span>`
        : `<span class="notula-caption-text"></span>`;

      const playBtn = opts.noplay
        ? ''
        : `<button type="button" class="notula-play-btn" aria-label="${escapeAttr(opts.caption ? `试听：${opts.caption}` : '试听乐谱')}"><span class="play-glyph" aria-hidden="true">▶</span><span class="play-label">试听</span></button>`;

      const figcaption =
        opts.caption || !opts.noplay
          ? `<figcaption class="notula-caption">${captionText}${playBtn}</figcaption>`
          : '';

      const stageClass = opts.panorama ? 'notula-stage is-panorama' : 'notula-stage';

      parent.children[index] = {
        type: 'html',
        value: `<figure class="notula-figure"${dataAttrs}><div class="${stageClass}">${svg}</div>${figcaption}</figure>`,
      };
    });

    // 2. Inline `notula:...` and `notula-compact:...` code spans
    visit(tree, 'inlineCode', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;
      const text = node.value || '';

      if (text.startsWith('notula:')) {
        const dsl = text.slice('notula:'.length).trim();
        if (!dsl) return;
        try {
          const { svg } = compileMicro(dsl, { standalone: true });
          parent.children[index] = {
            type: 'html',
            value: `<span class="notula-micro-inline">${svg}</span>`,
          };
        } catch (err) {
          console.warn('[remark-notula] Failed to render micro inline:', err);
        }
      } else if (text.startsWith('notula-compact:')) {
        const dsl = text.slice('notula-compact:'.length).trim();
        if (!dsl) return;
        try {
          const svg = renderToString(dsl, {
            standalone: true,
            mode: 'compact',
          });
          parent.children[index] = {
            type: 'html',
            value: `<span class="notula-compact-inline">${svg}</span>`,
          };
        } catch (err) {
          console.warn('[remark-notula] Failed to render compact inline:', err);
        }
      }
    });
  };
}
