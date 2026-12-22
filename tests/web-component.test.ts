import { describe, expect, it, vi, afterEach } from 'vitest';
import { defineKremeEditor, type KremeMdEditorElement } from '../src/web-component';

describe('<kreme-md-editor> Web Component', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers custom element, renders in Shadow DOM, and syncs value & theme', () => {
    defineKremeEditor();
    expect(customElements.get('kreme-md-editor')).toBeDefined();

    const el = document.createElement('kreme-md-editor') as KremeMdEditorElement;
    el.setAttribute('theme', 'dark');
    el.setAttribute('value', '# Shadow Editor');
    document.body.appendChild(el);

    expect(el.shadowRoot).not.toBeNull();
    expect(el.getMarkdown()).toBe('# Shadow Editor');
    expect(el.theme).toBe('dark');

    const changeSpy = vi.fn();
    el.addEventListener('change', changeSpy);

    el.setMarkdown('Updated via method', { emitUpdate: true });
    expect(el.getMarkdown()).toBe('Updated via method');
    expect(changeSpy).toHaveBeenCalledTimes(1);

    el.readOnly = true;
    expect(el.hasAttribute('readonly')).toBe(true);
    expect(el.editor?.isEditable()).toBe(false);

    el.remove();
    expect(el.editor).toBeNull();
  });
});
