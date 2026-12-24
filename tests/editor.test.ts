import { describe, expect, it, vi, afterEach } from 'vitest';
import { KremeEditor, DEFAULT_SLASH_ITEMS } from '../src';

describe('KremeEditor core', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts, round-trips markdown, and destroys cleanly', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const onReady = vi.fn();
    const editor = new KremeEditor({
      element: host,
      value: '# Hello\n\nParagraph with **bold** and *italic*.',
      onReady,
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(editor.getMarkdown()).toBe('# Hello\n\nParagraph with **bold** and *italic*.');
    expect(host.querySelector('.kreme-editor')).not.toBeNull();

    editor.destroy();
    expect(host.querySelector('.kreme-editor')).toBeNull();
  });

  it('emits change events when updated and syncs theme & editable state', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const onChange = vi.fn();
    const editor = new KremeEditor({
      element: host,
      value: 'Initial',
      theme: 'light',
      onChange,
    });

    editor.setMarkdown('## Updated\n\n- [x] Done', { emitUpdate: true });
    expect(onChange).toHaveBeenCalled();
    expect(editor.getMarkdown()).toBe('## Updated\n\n- [x] Done');

    editor.setTheme('dark');
    expect(editor.getTheme()).toBe('dark');
    expect(editor.rootElement.dataset.theme).toBe('dark');

    editor.setEditable(false);
    expect(editor.isEditable()).toBe(false);

    editor.destroy();
  });

  it('exposes Korean & English searchable default slash command items', () => {
    expect(DEFAULT_SLASH_ITEMS.length).toBeGreaterThanOrEqual(8);
    const todo = DEFAULT_SLASH_ITEMS.find((item) => item.id === 'todo');
    expect(todo?.keywords).toContain('할일');
    expect(todo?.keywords).toContain('todo');
  });

  it('attaches simple hover tooltips to bubble menu inline format buttons', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const editor = new KremeEditor({ element: host, value: 'Hello world' });
    const iconButtons = Array.from(
      host.querySelectorAll<HTMLButtonElement>('.kreme-bubble-menu .kreme-bubble-icon-btn'),
    );

    const tooltips = iconButtons.map((btn) => btn.dataset.tooltip);
    expect(tooltips).toEqual([
      'Bold',
      'Italic',
      'Underline',
      'Strikethrough',
      'Code',
      'Highlight',
      'Link',
      'Remove link',
    ]);
    // Avoid native browser double tooltips
    expect(iconButtons.every((btn) => !btn.hasAttribute('title'))).toBe(true);

    editor.destroy();
  });
});
