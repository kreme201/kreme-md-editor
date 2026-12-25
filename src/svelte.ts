import { KremeEditor } from './core/editor';
import type {
  KremeChangeEvent,
  KremeEditorInstance,
  KremeImageAttrs,
  KremeImageUploadErrorEvent,
  KremeImageUploadHandler,
  KremeImageUploadResult,
  KremeTheme,
  SlashCommandItem,
} from './types';

export interface KremeSvelteActionParams {
  /** Controlled or initial Markdown content */
  value?: string;
  placeholder?: string;
  theme?: KremeTheme;
  readOnly?: boolean;
  autofocus?: boolean | 'start' | 'end';
  slashCommands?: boolean;
  slashItems?: SlashCommandItem[];
  bubbleMenu?: boolean;
  minHeight?: string;
  /** Custom image upload handler (e.g. AJAX). Defaults to base64 Data URL when omitted. */
  onImageUpload?: KremeImageUploadHandler;
  onImageUploadError?: (error: Error, file: File) => void;
  onChange?: (markdown: string, detail: KremeChangeEvent) => void;
  onReady?: (editor: KremeEditorInstance) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export interface KremeSvelteActionReturn {
  update?: (params?: KremeSvelteActionParams) => void;
  destroy?: () => void;
}

/**
 * Svelte Action (`use:kremeEditor`) compatible with both Svelte 4 and Svelte 5.
 *
 * Also dispatches DOM CustomEvents (`kremechange`, `kremeready`, `kremefocus`, `kremeblur`)
 * on the host element for template event handler usage.
 */
export function kremeEditor(
  node: HTMLElement,
  initialParams: KremeSvelteActionParams = {},
): KremeSvelteActionReturn {
  let params = initialParams;

  const editor = new KremeEditor({
    element: node,
    value: params.value ?? '',
    placeholder: params.placeholder,
    theme: params.theme ?? 'light',
    editable: !(params.readOnly ?? false),
    autofocus: params.autofocus ?? false,
    slashCommands: params.slashCommands ?? true,
    slashItems: params.slashItems,
    bubbleMenu: params.bubbleMenu ?? true,
    minHeight: params.minHeight,
    onImageUpload: params.onImageUpload,
    onImageUploadError: (error, file) => {
      params.onImageUploadError?.(error, file);
      node.dispatchEvent(
        new CustomEvent<KremeImageUploadErrorEvent>('kremeimageuploaderror', {
          detail: { error, file },
        }),
      );
    },
    onChange: (detail) => {
      params.onChange?.(detail.markdown, detail);
      node.dispatchEvent(new CustomEvent<KremeChangeEvent>('kremechange', { detail }));
    },
    onReady: (instance) => {
      params.onReady?.(instance);
      node.dispatchEvent(new CustomEvent<KremeEditorInstance>('kremeready', { detail: instance }));
    },
    onFocus: () => {
      params.onFocus?.();
      node.dispatchEvent(new CustomEvent('kremefocus'));
    },
    onBlur: () => {
      params.onBlur?.();
      node.dispatchEvent(new CustomEvent('kremeblur'));
    },
  });

  return {
    update(nextParams: KremeSvelteActionParams = {}) {
      const prev = params;
      params = nextParams;

      if (nextParams.value !== undefined && nextParams.value !== editor.getMarkdown()) {
        editor.setMarkdown(nextParams.value, { emitUpdate: false });
      }

      if (nextParams.theme !== undefined && nextParams.theme !== prev.theme) {
        editor.setTheme(nextParams.theme);
      }

      if (nextParams.readOnly !== undefined && nextParams.readOnly !== prev.readOnly) {
        editor.setEditable(!nextParams.readOnly);
      }

      if (nextParams.minHeight !== undefined && nextParams.minHeight !== prev.minHeight) {
        editor.rootElement.style.setProperty('--kreme-min-height', nextParams.minHeight);
      }

      if (nextParams.onImageUpload !== prev.onImageUpload) {
        editor.setImageUploadHandler(nextParams.onImageUpload);
      }
    },
    destroy() {
      editor.destroy();
    },
  };
}

export interface KremeSvelteStore {
  subscribe(run: (value: string) => void): () => void;
  set(value: string): void;
  update(updater: (value: string) => string): void;
  get(): string;
}

/**
 * Framework-agnostic Svelte-compatible writable store (`$store` auto-subscription)
 * for managing Markdown document state in Svelte 4 & Svelte 5 without importing `svelte/store`.
 */
export function createKremeStore(initialValue = ''): KremeSvelteStore {
  let current = initialValue;
  const subscribers = new Set<(value: string) => void>();

  const notify = () => {
    for (const run of subscribers) {
      run(current);
    }
  };

  return {
    subscribe(run) {
      subscribers.add(run);
      run(current);
      return () => {
        subscribers.delete(run);
      };
    },
    set(value) {
      if (value === current) return;
      current = value;
      notify();
    },
    update(updater) {
      const next = updater(current);
      if (next === current) return;
      current = next;
      notify();
    },
    get() {
      return current;
    },
  };
}

export { KremeEditor };
export type {
  KremeChangeEvent,
  KremeEditorInstance,
  KremeImageAttrs,
  KremeImageUploadErrorEvent,
  KremeImageUploadHandler,
  KremeImageUploadResult,
  KremeTheme,
  SlashCommandItem,
};
