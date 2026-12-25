import type { JSONContent } from '@tiptap/core';
import type {
  KremeChangeEvent,
  KremeEditor,
  KremeEditorInstance,
  KremeImageAttrs,
  KremeImageUploadHandler,
  KremeTheme,
  SlashCommandItem,
} from '../types';

export interface KremeMdEditorSvelteProps {
  value?: string;
  placeholder?: string;
  theme?: KremeTheme;
  readOnly?: boolean;
  autofocus?: boolean | 'start' | 'end';
  slashCommands?: boolean;
  slashItems?: SlashCommandItem[];
  bubbleMenu?: boolean;
  minHeight?: string;
  class?: string;
  style?: string;
  onImageUpload?: KremeImageUploadHandler;
  onImageUploadError?: (error: Error, file: File) => void;
  onChange?: (markdown: string, detail: KremeChangeEvent) => void;
  onReady?: (editor: KremeEditorInstance) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export interface KremeMdEditorSvelteExports {
  getMarkdown(): string;
  setMarkdown(markdown: string, options?: { emitUpdate?: boolean }): void;
  getHTML(): string;
  getJSON(): JSONContent | null;
  insertImage(attrs: KremeImageAttrs): void;
  uploadImage(file: File): Promise<void>;
  openImagePicker(): void;
  focus(position?: 'start' | 'end' | boolean): void;
  blur(): void;
  getEditor(): KremeEditor | null;
}

declare const KremeMdEditor: {
  new (options: { target: Element; props?: KremeMdEditorSvelteProps }): KremeMdEditorSvelteExports;
  (internal: unknown, props: KremeMdEditorSvelteProps): KremeMdEditorSvelteExports;
};

export default KremeMdEditor;
