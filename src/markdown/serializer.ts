import type { JSONContent } from '@tiptap/core';

type Mark = NonNullable<JSONContent['marks']>[number];

function escapeMarkdownText(text: string): string {
  return text.replace(/([\\`*_{}[\]()#+\-.!~])/g, (match, _p1, offset, full) => {
    // Only escape characters that actually trigger markdown syntax in context
    if (match === '-' || match === '.' || match === '+' || match === '!') {
      return match;
    }
    if (match === '(' || match === ')' || match === '[' || match === ']') {
      return match;
    }
    if (match === '#' && offset > 0) {
      return match;
    }
    if (match === '_' && offset > 0 && offset < full.length - 1) {
      const prev = full[offset - 1];
      const next = full[offset + 1];
      if (/\w/.test(prev) && /\w/.test(next)) {
        return match;
      }
    }
    return `\\${match}`;
  });
}

function wrapInlineCode(text: string): string {
  const matches = text.match(/`+/g);
  const maxRun = matches ? Math.max(...matches.map((m) => m.length)) : 0;
  const fence = '`'.repeat(maxRun + 1);
  const needsPadding = text.startsWith('`') || text.endsWith('`');
  return needsPadding ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`;
}

function serializeTextNode(node: JSONContent): string {
  const raw = node.text ?? '';
  if (!raw) return '';

  const marks: Mark[] = node.marks ?? [];
  const hasCode = marks.some((m) => m.type === 'code');

  let result = hasCode ? wrapInlineCode(raw) : escapeMarkdownText(raw);

  // Apply marks in deterministic outer order (code already applied innermost)
  const orderedMarks = marks.filter((m) => m.type !== 'code');
  const priority: Record<string, number> = {
    bold: 1,
    italic: 2,
    strike: 3,
    underline: 4,
    highlight: 5,
    link: 6,
  };
  orderedMarks.sort((a, b) => (priority[a.type] ?? 99) - (priority[b.type] ?? 99));

  for (const mark of orderedMarks) {
    switch (mark.type) {
      case 'bold':
        result = `**${result}**`;
        break;
      case 'italic':
        result = `*${result}*`;
        break;
      case 'strike':
        result = `~~${result}~~`;
        break;
      case 'underline':
        result = `<u>${result}</u>`;
        break;
      case 'highlight':
        result = `==${result}==`;
        break;
      case 'link': {
        const href = String(mark.attrs?.href ?? '');
        const title = mark.attrs?.title ? ` "${String(mark.attrs.title)}"` : '';
        result = href ? `[${result}](${href}${title})` : result;
        break;
      }
      default:
        break;
    }
  }

  return result;
}

function serializeInline(nodes: JSONContent[] | undefined): string {
  if (!nodes || nodes.length === 0) return '';

  return nodes
    .map((child) => {
      if (child.type === 'text') return serializeTextNode(child);
      if (child.type === 'hardBreak') return '  \n';
      if (child.type === 'image') {
        const alt = String(child.attrs?.alt ?? '');
        const src = String(child.attrs?.src ?? '');
        const title = child.attrs?.title ? ` "${String(child.attrs.title)}"` : '';
        return `![${alt}](${src}${title})`;
      }
      return '';
    })
    .join('');
}

function indentLines(text: string, prefix: string, firstLinePrefix = prefix): string {
  const lines = text.split('\n');
  return lines
    .map((line, index) => {
      const p = index === 0 ? firstLinePrefix : prefix;
      return line.length > 0 ? `${p}${line}` : p.trimEnd();
    })
    .join('\n');
}

function serializeListItem(item: JSONContent, marker: string): string {
  const children = item.content ?? [];
  if (children.length === 0) return marker.trimEnd();

  const blocks: string[] = [];
  for (const child of children) {
    const serialized = serializeBlock(child);
    blocks.push(serialized);
  }

  const continuationIndent = ' '.repeat(marker.length);
  const [first, ...rest] = blocks;
  const firstPart = indentLines(first ?? '', continuationIndent, marker);
  if (rest.length === 0) {
    return firstPart;
  }

  const restPart = rest
    .map((block, idx) => {
      const childNode = children[idx + 1];
      const isNestedList =
        childNode?.type === 'bulletList' ||
        childNode?.type === 'orderedList' ||
        childNode?.type === 'taskList';
      const separator = isNestedList ? '\n' : '\n\n';
      return `${separator}${indentLines(block, continuationIndent)}`;
    })
    .join('');

  return `${firstPart}${restPart}`;
}

function serializeBlock(node: JSONContent): string {
  switch (node.type) {
    case 'paragraph':
      return serializeInline(node.content);

    case 'heading': {
      const level = Math.min(6, Math.max(1, Number(node.attrs?.level ?? 1)));
      const content = serializeInline(node.content);
      return `${'#'.repeat(level)} ${content}`.trimEnd();
    }

    case 'bulletList': {
      const items = node.content ?? [];
      return items.map((item) => serializeListItem(item, '- ')).join('\n');
    }

    case 'orderedList': {
      const start = Number(node.attrs?.start ?? 1);
      const items = node.content ?? [];
      return items
        .map((item, idx) => serializeListItem(item, `${start + idx}. `))
        .join('\n');
    }

    case 'taskList': {
      const items = node.content ?? [];
      return items
        .map((item) => {
          const checked = Boolean(item.attrs?.checked);
          const marker = checked ? '- [x] ' : '- [ ] ';
          return serializeListItem(item, marker);
        })
        .join('\n');
    }

    case 'blockquote': {
      const inner = serializeBlocks(node.content ?? []);
      return inner
        .split('\n')
        .map((line) => (line.length > 0 ? `> ${line}` : '>'))
        .join('\n');
    }

    case 'codeBlock': {
      const lang = String(node.attrs?.language ?? '').trim();
      const text = (node.content ?? []).map((n) => n.text ?? '').join('');
      const fenceMatches = text.match(/`{3,}/g);
      const maxFence = fenceMatches
        ? Math.max(...fenceMatches.map((m) => m.length))
        : 2;
      const fence = '`'.repeat(Math.max(3, maxFence + 1));
      return `${fence}${lang}\n${text}\n${fence}`;
    }

    case 'horizontalRule':
      return '---';

    case 'image': {
      const alt = String(node.attrs?.alt ?? '');
      const src = String(node.attrs?.src ?? '');
      const title = node.attrs?.title ? ` "${String(node.attrs.title)}"` : '';
      return `![${alt}](${src}${title})`;
    }

    default:
      if (node.content) {
        return serializeBlocks(node.content);
      }
      return '';
  }
}

function serializeBlocks(blocks: JSONContent[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    parts.push(serializeBlock(block));
  }
  return parts.join('\n\n').replace(/\n{3,}$/g, '\n\n').trimEnd();
}

/**
 * Convert a Tiptap / ProseMirror JSON document into clean GFM Markdown.
 */
export function jsonToMarkdown(doc: JSONContent): string {
  if (!doc || !doc.content || doc.content.length === 0) {
    return '';
  }

  // Empty single paragraph should serialize to empty string
  if (
    doc.content.length === 1 &&
    doc.content[0].type === 'paragraph' &&
    (!doc.content[0].content || doc.content[0].content.length === 0)
  ) {
    return '';
  }

  return serializeBlocks(doc.content);
}
