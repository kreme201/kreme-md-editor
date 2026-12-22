import type { JSONContent } from '@tiptap/core';
import { KremeEditor } from './core/editor';
import editorCss from './styles/editor.css?inline';
import type { KremeChangeEvent, KremeTheme, SlashCommandItem } from './types';

export class KremeMdEditorElement extends HTMLElement {
  public static get observedAttributes(): string[] {
    return ['value', 'theme', 'placeholder', 'readonly', 'min-height'];
  }

  private shadow: ShadowRoot;
  private mountEl: HTMLDivElement;
  private editorInstance: KremeEditor | null = null;
  private _value = '';
  private _slashItems?: SlashCommandItem[];
  private syncingFromEditor = false;

  constructor() {
    super();
    this.shadow = this.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = `:host { display: block; }\n${editorCss}`;

    this.mountEl = document.createElement('div');
    this.shadow.appendChild(styleEl);
    this.shadow.appendChild(this.mountEl);
  }

  public connectedCallback(): void {
    if (this.editorInstance) return;

    const initialValue = this._value || this.getAttribute('value') || '';
    const theme = (this.getAttribute('theme') as KremeTheme | null) ?? 'light';
    const placeholder = this.getAttribute('placeholder') ?? undefined;
    const editable = !this.hasAttribute('readonly');
    const minHeight = this.getAttribute('min-height') ?? undefined;
    const autofocus = this.hasAttribute('autofocus');

    this.editorInstance = new KremeEditor({
      element: this.mountEl,
      value: initialValue,
      theme,
      placeholder,
      editable,
      minHeight,
      autofocus,
      slashItems: this._slashItems,
      onChange: (detail: KremeChangeEvent) => {
        this.syncingFromEditor = true;
        this._value = detail.markdown;
        this.dispatchEvent(
          new CustomEvent<KremeChangeEvent>('change', {
            detail,
            bubbles: true,
            composed: true,
          }),
        );
        this.syncingFromEditor = false;
      },
      onReady: () => {
        this.dispatchEvent(
          new CustomEvent('ready', {
            detail: { editor: this.editorInstance },
            bubbles: true,
            composed: true,
          }),
        );
      },
      onFocus: () => {
        this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
      },
      onBlur: () => {
        this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
      },
    });
  }

  public disconnectedCallback(): void {
    this.editorInstance?.destroy();
    this.editorInstance = null;
  }

  public attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null,
  ): void {
    if (oldValue === newValue) return;

    switch (name) {
      case 'value':
        if (!this.syncingFromEditor) {
          this.value = newValue ?? '';
        }
        break;
      case 'theme':
        this.editorInstance?.setTheme((newValue as KremeTheme | null) ?? 'light');
        break;
      case 'readonly':
        this.editorInstance?.setEditable(newValue === null);
        break;
      case 'min-height':
        if (this.editorInstance && newValue) {
          this.editorInstance.rootElement.style.setProperty('--kreme-min-height', newValue);
        }
        break;
      default:
        break;
    }
  }

  public get value(): string {
    return this.editorInstance ? this.editorInstance.getMarkdown() : this._value;
  }

  public set value(markdown: string) {
    this._value = markdown ?? '';
    if (this.editorInstance) {
      this.editorInstance.setMarkdown(this._value, { emitUpdate: false });
    }
  }

  public get theme(): KremeTheme {
    return this.editorInstance?.getTheme() ?? ((this.getAttribute('theme') as KremeTheme) || 'light');
  }

  public set theme(next: KremeTheme) {
    this.setAttribute('theme', next);
    this.editorInstance?.setTheme(next);
  }

  public get readOnly(): boolean {
    return this.hasAttribute('readonly');
  }

  public set readOnly(flag: boolean) {
    if (flag) {
      this.setAttribute('readonly', '');
    } else {
      this.removeAttribute('readonly');
    }
    this.editorInstance?.setEditable(!flag);
  }

  public set slashItems(items: SlashCommandItem[] | undefined) {
    this._slashItems = items;
  }

  public get editor(): KremeEditor | null {
    return this.editorInstance;
  }

  public getMarkdown(): string {
    return this.editorInstance?.getMarkdown() ?? this._value;
  }

  public setMarkdown(markdown: string, options?: { emitUpdate?: boolean }): void {
    this._value = markdown;
    this.editorInstance?.setMarkdown(markdown, options);
  }

  public getHTML(): string {
    return this.editorInstance?.getHTML() ?? '';
  }

  public getJSON(): JSONContent | null {
    return this.editorInstance?.getJSON() ?? null;
  }

  public focus(options?: FocusOptions): void {
    super.focus(options);
    this.editorInstance?.focus();
  }
}

export function defineKremeEditor(tagName = 'kreme-md-editor'): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, KremeMdEditorElement);
  }
}

// Auto-register when imported in a browser environment
defineKremeEditor();

export type { KremeChangeEvent, KremeTheme, SlashCommandItem };
