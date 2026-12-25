import { Marked } from 'marked';

const markedInstance = new Marked({
  gfm: true,
  breaks: false,
});

/**
 * Replace ==highlight== syntax outside fenced code blocks and inline code spans.
 */
function preprocessHighlights(markdown: string): string {
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return parts
    .map((part, idx) => {
      // Odd indices are code blocks / inline code spans; leave untouched
      if (idx % 2 === 1) return part;
      return part.replace(/==([^=\n]+?)==/g, '<mark>$1</mark>');
    })
    .join('');
}

/**
 * Convert marked's GFM task list HTML into Tiptap's TaskList / TaskItem DOM format.
 */
function convertTaskListsToTiptap(html: string): string {
  if (typeof DOMParser === 'undefined') {
    return html;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, 'text/html');
  const root = doc.body.firstElementChild;
  if (!root) return html;

  const lists = Array.from(root.querySelectorAll('ul'));
  for (const ul of lists) {
    const items = Array.from(ul.children).filter((el) => el.tagName === 'LI');
    const isTaskList =
      items.length > 0 &&
      items.every((li) => {
        const firstInput = li.querySelector(':scope > input[type="checkbox"], :scope > p > input[type="checkbox"]');
        return Boolean(firstInput);
      });

    if (!isTaskList) continue;

    ul.setAttribute('data-type', 'taskList');
    for (const li of items) {
      const checkbox = li.querySelector(
        ':scope > input[type="checkbox"], :scope > p > input[type="checkbox"]',
      ) as HTMLInputElement | null;

      const checked = Boolean(checkbox?.hasAttribute('checked'));
      li.setAttribute('data-type', 'taskItem');
      li.setAttribute('data-checked', checked ? 'true' : 'false');

      if (checkbox) {
        const nextSibling = checkbox.nextSibling;
        checkbox.remove();
        if (nextSibling && nextSibling.nodeType === Node.TEXT_NODE && nextSibling.textContent) {
          nextSibling.textContent = nextSibling.textContent.replace(/^\s+/, '');
        }
      }
    }
  }

  // Unwrap standalone <p><img ...></p> so block-level Image nodes do not leave empty paragraphs
  const paragraphs = Array.from(root.querySelectorAll('p'));
  for (const p of paragraphs) {
    const meaningfulNodes = Array.from(p.childNodes).filter(
      (node) => !(node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()),
    );
    if (meaningfulNodes.length === 1 && meaningfulNodes[0].nodeName === 'IMG') {
      p.replaceWith(meaningfulNodes[0]);
    }
  }

  return root.innerHTML;
}

/**
 * Convert a GFM Markdown string into Tiptap-compatible HTML.
 */
export function markdownToHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n?/g, '\n');
  if (!normalized.trim()) {
    return '';
  }

  const withHighlights = preprocessHighlights(normalized);
  const rawHtml = markedInstance.parse(withHighlights, { async: false });
  return convertTaskListsToTiptap(rawHtml);
}
