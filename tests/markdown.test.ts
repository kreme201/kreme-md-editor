import { describe, expect, it } from 'vitest';
import { markdownToHtml, jsonToMarkdown } from '../src/markdown';

describe('markdown parser and serializer', () => {
  it('parses GFM task lists into Tiptap taskList / taskItem attributes', () => {
    const html = markdownToHtml('- [x] Done item\n- [ ] Open item');
    expect(html).toContain('data-type="taskList"');
    expect(html).toContain('data-type="taskItem"');
    expect(html).toContain('data-checked="true"');
    expect(html).toContain('data-checked="false"');
  });

  it('converts ==highlight== outside code blocks only', () => {
    const html = markdownToHtml('Hello ==world== and `==literal==`');
    expect(html).toContain('<mark>world</mark>');
    expect(html).toContain('<code>==literal==</code>');
  });

  it('returns empty string for blank markdown', () => {
    expect(markdownToHtml('   \n  ')).toBe('');
    expect(jsonToMarkdown({ type: 'doc', content: [{ type: 'paragraph' }] })).toBe('');
  });

  it('serializes rich Tiptap JSON into clean GFM markdown', () => {
    const md = jsonToMarkdown({
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Title' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Bold', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' and ' },
            { type: 'text', text: 'highlighted', marks: [{ type: 'highlight' }] },
            { type: 'text', text: ' ' },
            {
              type: 'text',
              text: 'link',
              marks: [{ type: 'link', attrs: { href: 'https://example.com' } }],
            },
          ],
        },
        {
          type: 'taskList',
          content: [
            {
              type: 'taskItem',
              attrs: { checked: true },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ship v0.1' }] }],
            },
            {
              type: 'taskItem',
              attrs: { checked: false },
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Write docs' }] }],
            },
          ],
        },
        {
          type: 'codeBlock',
          attrs: { language: 'ts' },
          content: [{ type: 'text', text: 'const x = 1;' }],
        },
        {
          type: 'blockquote',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Quoted text' }] }],
        },
        { type: 'horizontalRule' },
      ],
    });

    expect(md).toBe(
      [
        '# Title',
        '',
        '**Bold** and ==highlighted== [link](https://example.com)',
        '',
        '- [x] Ship v0.1',
        '- [ ] Write docs',
        '',
        '```ts',
        'const x = 1;',
        '```',
        '',
        '> Quoted text',
        '',
        '---',
      ].join('\n'),
    );
  });
});
