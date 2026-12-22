import { describe, expect, it, vi, afterEach } from 'vitest';
import { createKremeStore, kremeEditor } from '../src/svelte';
import type { KremeEditorInstance } from '../src';

describe('Svelte adapter (kremeEditor action & store)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('mounts via Svelte action, updates reactively, dispatches events, and destroys cleanly', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    let instance: KremeEditorInstance | null = null;
    const onReady = vi.fn((editor: KremeEditorInstance) => {
      instance = editor;
    });
    const onChange = vi.fn();
    const domChangeSpy = vi.fn();

    host.addEventListener('kremechange', domChangeSpy);

    const action = kremeEditor(host, {
      value: '# Hello Svelte',
      theme: 'light',
      readOnly: false,
      onReady,
      onChange,
    });

    expect(onReady).toHaveBeenCalledTimes(1);
    expect(instance).not.toBeNull();
    expect(instance!.getMarkdown()).toBe('# Hello Svelte');

    // Reactive update via Svelte action `update` without recreating the editor
    const rootBefore = host.querySelector('.kreme-editor');
    action.update?.({
      value: '## Updated from Svelte',
      theme: 'dark',
      readOnly: true,
      minHeight: '320px',
      onChange,
    });

    expect(host.querySelector('.kreme-editor')).toBe(rootBefore);
    expect(instance!.getMarkdown()).toBe('## Updated from Svelte');
    expect(instance!.getTheme()).toBe('dark');
    expect(instance!.isEditable()).toBe(false);
    expect(instance!.rootElement.style.getPropertyValue('--kreme-min-height')).toBe('320px');

    // Programmatic update with emitUpdate triggers both callback and DOM CustomEvent
    instance!.setEditable(true);
    instance!.setMarkdown('Changed content', { emitUpdate: true });
    expect(onChange).toHaveBeenCalledWith(
      'Changed content',
      expect.objectContaining({ markdown: 'Changed content' }),
    );
    expect(domChangeSpy).toHaveBeenCalledTimes(1);

    action.destroy?.();
    expect(host.querySelector('.kreme-editor')).toBeNull();
  });

  it('implements the Svelte writable store contract cleanly', () => {
    const store = createKremeStore('# Initial');
    const seen: string[] = [];

    const unsubscribe = store.subscribe((val) => seen.push(val));
    expect(seen).toEqual(['# Initial']);

    store.set('# Second');
    store.set('# Second'); // no-op for identical value
    store.update((prev) => `${prev}\n\nMore`);

    expect(store.get()).toBe('# Second\n\nMore');
    expect(seen).toEqual(['# Initial', '# Second', '# Second\n\nMore']);

    unsubscribe();
    store.set('# Ignored');
    expect(seen).toHaveLength(3);
  });
});
