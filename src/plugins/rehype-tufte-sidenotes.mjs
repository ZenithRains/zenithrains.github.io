import { visit } from 'unist-util-visit';

/**
 * Rehype plugin that converts standard remark-gfm Markdown footnotes (`[^id]`)
 * into Tufte-style right-hand sidenotes on wide screens and click-to-expand
 * inline notes on narrow/mobile screens.
 *
 * Authors write 100% standard Obsidian-compatible Markdown footnotes.
 */
export default function rehypeTufteSidenotes() {
  return (tree) => {
    const definitions = new Map();
    let footnoteSectionNode = null;
    let footnoteSectionParent = null;

    // 1. Find the remark-gfm <section data-footnotes> and collect definitions
    visit(tree, 'element', (node, _index, parent) => {
      if (
        node.tagName === 'section' &&
        (node.properties?.dataFootnotes !== undefined ||
          (Array.isArray(node.properties?.className) &&
            node.properties.className.includes('footnotes')))
      ) {
        footnoteSectionNode = node;
        footnoteSectionParent = parent;

        visit(node, 'element', (li) => {
          if (li.tagName !== 'li' || !li.properties?.id) return;
          const id = String(li.properties.id);
          // Clone inline children from paragraphs inside <li>, stripping backref links
          const inlineNodes = [];
          for (const child of li.children || []) {
            if (child.type === 'element' && child.tagName === 'p') {
              if (inlineNodes.length > 0) {
                inlineNodes.push({ type: 'text', value: ' ' });
              }
              for (const pChild of child.children || []) {
                if (
                  pChild.type === 'element' &&
                  pChild.tagName === 'a' &&
                  pChild.properties?.dataFootnoteBackref !== undefined
                ) {
                  continue;
                }
                inlineNodes.push(pChild);
              }
            } else if (child.type === 'text' && child.value.trim()) {
              inlineNodes.push(child);
            }
          }
          // Trim trailing whitespace from last text node
          while (
            inlineNodes.length > 0 &&
            inlineNodes[inlineNodes.length - 1].type === 'text' &&
            !inlineNodes[inlineNodes.length - 1].value.trim()
          ) {
            inlineNodes.pop();
          }
          definitions.set(id, inlineNodes);
        });
      }
    });

    if (definitions.size === 0) return;

    // 2. Replace each <sup><a data-footnote-ref href="#user-content-fn-...">N</a></sup>
    //    with a Tufte sidenote triplet: <label> + <input hidden> + <span class="sidenote">
    let counter = 0;
    visit(tree, 'element', (node, index, parent) => {
      if (!parent || typeof index !== 'number') return;
      if (node.tagName !== 'sup' || !node.children?.length) return;

      const link = node.children.find(
        (c) =>
          c.type === 'element' &&
          c.tagName === 'a' &&
          c.properties?.dataFootnoteRef !== undefined
      );
      if (!link) return;

      const href = String(link.properties?.href || '');
      const targetId = href.startsWith('#') ? href.slice(1) : href;
      const content = definitions.get(targetId);
      if (!content) return;

      counter += 1;
      const numLabel = String(counter);
      const inputId = `sn-${counter}`;
      const bodyId = `sn-${counter}-body`;

      const replacement = [
        {
          type: 'element',
          tagName: 'label',
          properties: {
            htmlFor: inputId,
            className: ['sidenote-number'],
            tabIndex: 0,
            role: 'button',
            ariaExpanded: 'false',
            ariaControls: bodyId,
          },
          children: [{ type: 'text', value: numLabel }],
        },
        {
          type: 'element',
          tagName: 'input',
          properties: {
            type: 'checkbox',
            id: inputId,
            className: ['sidenote-toggle'],
            hidden: true,
          },
          children: [],
        },
        {
          type: 'element',
          tagName: 'span',
          properties: {
            id: bodyId,
            className: ['sidenote'],
          },
          children: [
            {
              type: 'element',
              tagName: 'span',
              properties: { className: ['sidenote-ref'] },
              children: [{ type: 'text', value: `${numLabel}.` }],
            },
            { type: 'text', value: ' ' },
            ...content,
          ],
        },
      ];

      parent.children.splice(index, 1, ...replacement);
      return index + replacement.length;
    });

    // 3. Remove the bottom footnotes section now that every note is a sidenote
    if (footnoteSectionNode && footnoteSectionParent?.children) {
      const idx = footnoteSectionParent.children.indexOf(footnoteSectionNode);
      if (idx !== -1) {
        footnoteSectionParent.children.splice(idx, 1);
      }
    }
  };
}
