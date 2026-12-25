export { KremeEditor } from './core/editor';
export { DEFAULT_SLASH_ITEMS } from './extensions/slash-command';
export { fileToDataUrl } from './extensions/image-upload';
export { markdownToHtml, jsonToMarkdown } from './markdown';
export type {
  KremeTheme,
  SlashCommandContext,
  SlashCommandItem,
  KremeImageAttrs,
  KremeImageUploadResult,
  KremeImageUploadHandler,
  KremeImageUploadErrorEvent,
  KremeChangeEvent,
  KremeEditorOptions,
  KremeEditorEventMap,
  KremeEditorInstance,
} from './types';
