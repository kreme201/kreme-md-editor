import type { Editor, JSONContent, Range } from '@tiptap/core';

export type KremeTheme = 'light' | 'dark' | 'auto';

export interface SlashCommandContext {
  editor: Editor;
  range: Range;
}

export interface SlashCommandItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  keywords: string[];
  group?: string;
  shortcut?: string;
  command: (ctx: SlashCommandContext) => void;
}

export interface KremeImageAttrs {
  src: string;
  alt?: string;
  title?: string;
}

export interface KremeImageUploadResult {
  src: string;
  alt?: string;
  title?: string;
}

/**
 * Custom image upload callback (e.g. AJAX / fetch / S3 upload).
 * Return the uploaded image URL string or `{ src, alt?, title? }`.
 * Returning `null` or `undefined` cancels automatic insertion.
 */
export type KremeImageUploadHandler = (
  file: File,
) =>
  | string
  | KremeImageUploadResult
  | null
  | undefined
  | Promise<string | KremeImageUploadResult | null | undefined>;

export interface KremeImageUploadErrorEvent {
  error: Error;
  file: File;
}

export interface KremeChangeEvent {
  markdown: string;
  html: string;
  json: JSONContent;
}

export interface KremeEditorOptions {
  /** Mount target element */
  element: HTMLElement;
  /** Initial Markdown content */
  value?: string;
  /** Placeholder text shown on empty lines */
  placeholder?: string;
  /** Visual theme: 'light' | 'dark' | 'auto' */
  theme?: KremeTheme;
  /** Whether the editor is editable (default: true) */
  editable?: boolean;
  /** Focus the editor on mount (default: false) */
  autofocus?: boolean | 'start' | 'end';
  /** Enable Notion-style '/' slash command menu (default: true) */
  slashCommands?: boolean;
  /** Custom slash command items (replaces default items if provided) */
  slashItems?: SlashCommandItem[];
  /** Enable Notion-style floating bubble toolbar on selection (default: true) */
  bubbleMenu?: boolean;
  /** Minimum height of the editable surface (CSS value, e.g. '240px') */
  minHeight?: string;
  /**
   * Custom image upload handler (e.g. AJAX upload).
   * When omitted, images are embedded directly as base64 Data URLs.
   */
  onImageUpload?: KremeImageUploadHandler;
  /** Fired when an image upload or Data URL conversion fails */
  onImageUploadError?: (error: Error, file: File) => void;
  /** Fired whenever the document content changes */
  onChange?: (event: KremeChangeEvent) => void;
  /** Fired once the editor is initialized */
  onReady?: (editor: KremeEditorInstance) => void;
  /** Fired when editor gains focus */
  onFocus?: () => void;
  /** Fired when editor loses focus */
  onBlur?: () => void;
}

export interface KremeEditorEventMap {
  change: KremeChangeEvent;
  ready: KremeEditorInstance;
  focus: void;
  blur: void;
  'image-upload-error': KremeImageUploadErrorEvent;
}

export interface KremeEditorInstance {
  readonly tiptap: Editor;
  readonly rootElement: HTMLElement;
  getMarkdown(): string;
  setMarkdown(markdown: string, options?: { emitUpdate?: boolean }): void;
  getHTML(): string;
  setHTML(html: string, options?: { emitUpdate?: boolean }): void;
  getJSON(): JSONContent;
  setJSON(json: JSONContent, options?: { emitUpdate?: boolean }): void;
  insertImage(attrs: KremeImageAttrs): void;
  uploadImage(file: File): Promise<void>;
  openImagePicker(): void;
  setImageUploadHandler(handler: KremeImageUploadHandler | undefined): void;
  setTheme(theme: KremeTheme): void;
  getTheme(): KremeTheme;
  setEditable(editable: boolean): void;
  isEditable(): boolean;
  focus(position?: 'start' | 'end' | boolean): void;
  blur(): void;
  isEmpty(): boolean;
  on<K extends keyof KremeEditorEventMap>(
    event: K,
    handler: (payload: KremeEditorEventMap[K]) => void,
  ): () => void;
  off<K extends keyof KremeEditorEventMap>(
    event: K,
    handler: (payload: KremeEditorEventMap[K]) => void,
  ): void;
  destroy(): void;
}
