import { Editor, type Extensions, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import { markdownToHtml, jsonToMarkdown } from '../markdown';
import { createSlashCommandExtension, DEFAULT_SLASH_ITEMS } from '../extensions/slash-command';
import { BubbleMenuController } from '../extensions/bubble-menu';
import {
  createImageDropPasteExtension,
  ImageUploadController,
} from '../extensions/image-upload';
import type {
  KremeEditorEventMap,
  KremeEditorInstance,
  KremeEditorOptions,
  KremeImageAttrs,
  KremeImageUploadHandler,
  KremeTheme,
} from '../types';

type Listener<T> = (payload: T) => void;

export class KremeEditor implements KremeEditorInstance {
  public readonly tiptap: Editor;
  public readonly rootElement: HTMLElement;

  private readonly contentEl: HTMLDivElement;
  private readonly bubbleMenu?: BubbleMenuController;
  private readonly imageUpload: ImageUploadController;
  private imageUploadHandler?: KremeImageUploadHandler;
  private readonly listeners: {
    [K in keyof KremeEditorEventMap]: Set<Listener<KremeEditorEventMap[K]>>;
  } = {
    change: new Set(),
    ready: new Set(),
    focus: new Set(),
    blur: new Set(),
    'image-upload-error': new Set(),
  };

  private theme: KremeTheme;
  private lastMarkdown: string;

  constructor(options: KremeEditorOptions) {
    if (!options?.element) {
      throw new Error('KremeEditor requires a mount `element`.');
    }

    this.theme = options.theme ?? 'light';
    this.imageUploadHandler = options.onImageUpload;

    this.rootElement = document.createElement('div');
    this.rootElement.className = 'kreme-editor';
    this.rootElement.dataset.theme = this.theme;
    if (options.minHeight) {
      this.rootElement.style.setProperty('--kreme-min-height', options.minHeight);
    }

    this.contentEl = document.createElement('div');
    this.contentEl.className = 'kreme-editor-content';
    this.rootElement.appendChild(this.contentEl);
    options.element.appendChild(this.rootElement);

    if (options.onChange) this.listeners.change.add(options.onChange);
    if (options.onReady) this.listeners.ready.add(options.onReady);
    if (options.onFocus) this.listeners.focus.add(options.onFocus);
    if (options.onBlur) this.listeners.blur.add(options.onBlur);
    if (options.onImageUploadError) {
      const errHandler = options.onImageUploadError;
      this.listeners['image-upload-error'].add(({ error, file }) => errHandler(error, file));
    }

    const extensions: Extensions = [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Highlight.configure({
        multicolor: false,
      }),
      Image.configure({
        allowBase64: true,
        inline: false,
      }),
      createImageDropPasteExtension({
        onFiles: (files, insertPos) => {
          void this.imageUpload.uploadFiles(files, insertPos);
        },
      }),
      Placeholder.configure({
        placeholder: ({ node }) => {
          if (node.type.name === 'heading') {
            return `Heading ${node.attrs.level ?? 1}`;
          }
          return options.placeholder ?? "내용을 입력하거나 '/'로 명령어를 열어보세요...";
        },
        includeChildren: false,
      }),
    ];

    if (options.slashCommands !== false) {
      extensions.push(
        createSlashCommandExtension({
          items: options.slashItems ?? DEFAULT_SLASH_ITEMS,
          container: this.rootElement,
        }),
      );
    }

    const initialHtml = options.value ? markdownToHtml(options.value) : '';
    this.lastMarkdown = options.value ?? '';

    this.tiptap = new Editor({
      element: this.contentEl,
      extensions,
      content: initialHtml,
      editable: options.editable ?? true,
      autofocus: options.autofocus ?? false,
      onUpdate: () => {
        const json = this.tiptap.getJSON();
        const markdown = jsonToMarkdown(json);
        this.lastMarkdown = markdown;
        this.emit('change', {
          markdown,
          html: this.tiptap.getHTML(),
          json,
        });
      },
      onFocus: () => {
        this.emit('focus', undefined);
      },
      onBlur: () => {
        this.emit('blur', undefined);
      },
    });

    this.imageUpload = new ImageUploadController({
      editor: this.tiptap,
      container: this.rootElement,
      getUploadHandler: () => this.imageUploadHandler,
      onError: (error, file) => {
        this.emit('image-upload-error', { error, file });
      },
    });

    if (options.bubbleMenu !== false) {
      this.bubbleMenu = new BubbleMenuController(this.tiptap, this.rootElement);
    }

    this.lastMarkdown = this.getMarkdown();
    this.emit('ready', this);
  }

  private emit<K extends keyof KremeEditorEventMap>(
    event: K,
    payload: KremeEditorEventMap[K],
  ): void {
    for (const handler of this.listeners[event]) {
      handler(payload);
    }
  }

  public getMarkdown(): string {
    return jsonToMarkdown(this.tiptap.getJSON());
  }

  public setMarkdown(markdown: string, options?: { emitUpdate?: boolean }): void {
    const normalized = markdown.replace(/\r\n?/g, '\n');
    if (normalized === this.lastMarkdown && normalized === this.getMarkdown()) {
      return;
    }
    const html = markdownToHtml(normalized);
    this.tiptap.commands.setContent(html, { emitUpdate: options?.emitUpdate ?? false });
    this.lastMarkdown = this.getMarkdown();
  }

  public getHTML(): string {
    return this.tiptap.getHTML();
  }

  public setHTML(html: string, options?: { emitUpdate?: boolean }): void {
    this.tiptap.commands.setContent(html, { emitUpdate: options?.emitUpdate ?? false });
    this.lastMarkdown = this.getMarkdown();
  }

  public getJSON(): JSONContent {
    return this.tiptap.getJSON();
  }

  public setJSON(json: JSONContent, options?: { emitUpdate?: boolean }): void {
    this.tiptap.commands.setContent(json, { emitUpdate: options?.emitUpdate ?? false });
    this.lastMarkdown = this.getMarkdown();
  }

  public insertImage(attrs: KremeImageAttrs): void {
    this.imageUpload.insertImage(attrs);
  }

  public uploadImage(file: File): Promise<void> {
    return this.imageUpload.uploadFile(file);
  }

  public openImagePicker(): void {
    this.imageUpload.openFilePicker();
  }

  public setImageUploadHandler(handler: KremeImageUploadHandler | undefined): void {
    this.imageUploadHandler = handler;
  }

  public setTheme(theme: KremeTheme): void {
    this.theme = theme;
    this.rootElement.dataset.theme = theme;
  }

  public getTheme(): KremeTheme {
    return this.theme;
  }

  public setEditable(editable: boolean): void {
    this.tiptap.setEditable(editable, false);
    if (!editable) {
      this.bubbleMenu?.hide();
      this.imageUpload.closePopover();
    }
  }

  public isEditable(): boolean {
    return this.tiptap.isEditable;
  }

  public focus(position?: 'start' | 'end' | boolean): void {
    if (position === undefined || position === true) {
      this.tiptap.commands.focus();
    } else if (position === false) {
      this.tiptap.commands.blur();
    } else {
      this.tiptap.commands.focus(position);
    }
  }

  public blur(): void {
    this.tiptap.commands.blur();
  }

  public isEmpty(): boolean {
    return this.tiptap.isEmpty;
  }

  public on<K extends keyof KremeEditorEventMap>(
    event: K,
    handler: (payload: KremeEditorEventMap[K]) => void,
  ): () => void {
    this.listeners[event].add(handler);
    return () => this.off(event, handler);
  }

  public off<K extends keyof KremeEditorEventMap>(
    event: K,
    handler: (payload: KremeEditorEventMap[K]) => void,
  ): void {
    this.listeners[event].delete(handler);
  }

  public destroy(): void {
    this.bubbleMenu?.destroy();
    this.imageUpload.destroy();
    this.tiptap.destroy();
    this.rootElement.remove();
    this.listeners.change.clear();
    this.listeners.ready.clear();
    this.listeners.focus.clear();
    this.listeners.blur.clear();
    this.listeners['image-upload-error'].clear();
  }
}
