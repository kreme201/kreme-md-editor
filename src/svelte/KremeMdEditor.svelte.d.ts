import type { JSONContent } from '@tiptap/core';
import type {
  KremeChangeEvent,
  KremeEditor,
  KremeEditorInstance,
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
  focus(position?: 'start' | 'end' | boolean): void;
  blur(): void;
  getEditor(): KremeEditor | null;
}

declare const KremeMdEditor: {
  new (options: { target: Element; props?: KremeMdEditorSvelteProps }): KremeMdEditorSvelteExports;
  (internal: unknown, props: KremeMdEditorSvelteProps): KremeMdEditorSvelteExports;
};

export default KremeMdEditor;
