import { Extension, type Editor } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { computePosition, flip, offset, shift, type VirtualElement } from '@floating-ui/dom';
import type { KremeImageAttrs, KremeImageUploadHandler } from '../types';

export const OPEN_IMAGE_POPOVER_EVENT = 'kreme:open-image-popover';

/**
 * Default image handler: embeds the file inline as a base64 Data URL.
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file as Data URL.'));
      }
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('Failed to read image file.'));
    };
    reader.readAsDataURL(file);
  });
}

function extractImageFiles(fileList: FileList | null | undefined): File[] {
  if (!fileList || fileList.length === 0) return [];
  return Array.from(fileList).filter((file) => file.type.startsWith('image/'));
}

function extractPastedImages(clipboardData: DataTransfer | null): File[] {
  if (!clipboardData) return [];

  const fromFiles = extractImageFiles(clipboardData.files);
  if (fromFiles.length > 0) return fromFiles;

  const fromItems: File[] = [];
  if (clipboardData.items) {
    for (const item of Array.from(clipboardData.items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) fromItems.push(file);
      }
    }
  }
  return fromItems;
}

export interface ImageDropPasteOptions {
  onFiles: (files: File[], insertPos?: number) => void;
}

export function createImageDropPasteExtension(options: ImageDropPasteOptions) {
  return Extension.create({
    name: 'kremeImageDropPaste',

    addProseMirrorPlugins() {
      return [
        new Plugin({
          key: new PluginKey('kremeImageDropPaste'),
          props: {
            handleDrop: (view, event) => {
              if (!this.editor.isEditable) return false;
              const files = extractImageFiles(event.dataTransfer?.files);
              if (files.length === 0) return false;

              event.preventDefault();
              const coords = view.posAtCoords({
                left: event.clientX,
                top: event.clientY,
              });
              options.onFiles(files, coords?.pos);
              return true;
            },
            handlePaste: (_view, event) => {
              if (!this.editor.isEditable) return false;
              const files = extractPastedImages(event.clipboardData);
              if (files.length === 0) return false;

              event.preventDefault();
              options.onFiles(files);
              return true;
            },
          },
        }),
      ];
    },
  });
}

export interface ImageUploadControllerOptions {
  editor: Editor;
  container: HTMLElement;
  getUploadHandler: () => KremeImageUploadHandler | undefined;
  onError: (error: Error, file: File) => void;
}

export class ImageUploadController {
  private readonly editor: Editor;
  private readonly container: HTMLElement;
  private readonly getUploadHandler: () => KremeImageUploadHandler | undefined;
  private readonly onError: (error: Error, file: File) => void;

  private readonly fileInput: HTMLInputElement;
  private readonly popoverEl: HTMLDivElement;
  private readonly urlInput: HTMLInputElement;
  private readonly toastEl: HTMLDivElement;

  private pendingCount = 0;
  private popoverOpen = false;
  private destroyed = false;

  private readonly handleOpenEvent: () => void;
  private readonly handleOutsideClick: (event: MouseEvent) => void;
  private readonly handleKeyDown: (event: KeyboardEvent) => void;

  constructor(options: ImageUploadControllerOptions) {
    this.editor = options.editor;
    this.container = options.container;
    this.getUploadHandler = options.getUploadHandler;
    this.onError = options.onError;

    // 1. Hidden file input
    this.fileInput = document.createElement('input');
    this.fileInput.type = 'file';
    this.fileInput.accept = 'image/*';
    this.fileInput.multiple = true;
    this.fileInput.hidden = true;
    this.fileInput.addEventListener('change', () => {
      const files = extractImageFiles(this.fileInput.files);
      this.fileInput.value = '';
      if (files.length > 0) {
        this.closePopover();
        void this.uploadFiles(files);
      }
    });
    this.container.appendChild(this.fileInput);

    // 2. Notion-style image insert popover (File upload + URL embed)
    this.popoverEl = document.createElement('div');
    this.popoverEl.className = 'kreme-image-popover';
    this.popoverEl.setAttribute('role', 'dialog');
    this.popoverEl.setAttribute('aria-label', 'Insert image');
    this.popoverEl.hidden = true;

    const uploadBtn = document.createElement('button');
    uploadBtn.type = 'button';
    uploadBtn.className = 'kreme-image-upload-btn';
    uploadBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg><span>파일 선택하여 업로드</span>`;
    uploadBtn.addEventListener('click', () => {
      this.openFilePicker();
    });

    const divider = document.createElement('div');
    divider.className = 'kreme-image-popover-divider';
    divider.textContent = '또는 이미지 URL 입력';

    const urlForm = document.createElement('div');
    urlForm.className = 'kreme-image-url-form';

    this.urlInput = document.createElement('input');
    this.urlInput.type = 'url';
    this.urlInput.className = 'kreme-image-url-input';
    this.urlInput.placeholder = 'https://example.com/image.png';
    this.urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.submitUrl();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closePopover(true);
      }
    });

    const insertUrlBtn = document.createElement('button');
    insertUrlBtn.type = 'button';
    insertUrlBtn.className = 'kreme-image-url-submit';
    insertUrlBtn.textContent = '삽입';
    insertUrlBtn.addEventListener('click', () => {
      this.submitUrl();
    });

    urlForm.appendChild(this.urlInput);
    urlForm.appendChild(insertUrlBtn);

    const hint = document.createElement('div');
    hint.className = 'kreme-image-popover-hint';
    hint.textContent = '이미지를 에디터에 드래그 앤 드롭하거나 붙여넣기(⌘V)할 수도 있습니다.';

    this.popoverEl.appendChild(uploadBtn);
    this.popoverEl.appendChild(divider);
    this.popoverEl.appendChild(urlForm);
    this.popoverEl.appendChild(hint);
    this.container.appendChild(this.popoverEl);

    // 3. Subtle uploading toast
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'kreme-upload-toast';
    this.toastEl.setAttribute('role', 'status');
    this.toastEl.setAttribute('aria-live', 'polite');
    this.toastEl.hidden = true;
    this.container.appendChild(this.toastEl);

    this.handleOpenEvent = () => {
      if (this.editor.isEditable) {
        this.openPopover();
      }
    };

    this.handleOutsideClick = (event: MouseEvent) => {
      if (!this.popoverOpen) return;
      const path = event.composedPath();
      if (!path.includes(this.popoverEl)) {
        this.closePopover();
      }
    };

    this.handleKeyDown = (event: KeyboardEvent) => {
      if (this.popoverOpen && event.key === 'Escape') {
        event.preventDefault();
        this.closePopover(true);
      }
    };

    this.container.addEventListener(OPEN_IMAGE_POPOVER_EVENT, this.handleOpenEvent);
    document.addEventListener('mousedown', this.handleOutsideClick);
    document.addEventListener('keydown', this.handleKeyDown);
  }

  private submitUrl(): void {
    const raw = this.urlInput.value.trim();
    if (!raw) return;
    const src = /^https?:\/\/|^data:image\/|^\//i.test(raw) ? raw : `https://${raw}`;
    this.insertImage({ src });
    this.urlInput.value = '';
    this.closePopover(true);
  }

  private updateToast(): void {
    if (this.destroyed) return;
    if (this.pendingCount <= 0) {
      this.toastEl.hidden = true;
      this.toastEl.textContent = '';
    } else {
      this.toastEl.textContent =
        this.pendingCount > 1
          ? `이미지 ${this.pendingCount}개 업로드 중...`
          : '이미지 업로드 중...';
      this.toastEl.hidden = false;
    }
  }

  public insertImage(attrs: KremeImageAttrs, insertPos?: number): void {
    if (this.destroyed || !attrs.src) return;

    const chain = this.editor.chain().focus();
    if (typeof insertPos === 'number') {
      chain.setTextSelection(insertPos);
    }
    chain
      .setImage({
        src: attrs.src,
        alt: attrs.alt ?? '',
        title: attrs.title,
      })
      .run();
  }

  public async uploadFile(file: File, insertPos?: number): Promise<void> {
    if (this.destroyed || !this.editor.isEditable) return;

    this.pendingCount += 1;
    this.updateToast();

    try {
      const customHandler = this.getUploadHandler();
      const result = customHandler
        ? await customHandler(file)
        : await fileToDataUrl(file);

      if (this.destroyed || !result) return;

      if (typeof result === 'string') {
        this.insertImage({ src: result, alt: file.name }, insertPos);
      } else if (result.src) {
        this.insertImage(
          {
            src: result.src,
            alt: result.alt ?? file.name,
            title: result.title,
          },
          insertPos,
        );
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.onError(error, file);
    } finally {
      this.pendingCount = Math.max(0, this.pendingCount - 1);
      this.updateToast();
    }
  }

  public async uploadFiles(files: File[], insertPos?: number): Promise<void> {
    for (let i = 0; i < files.length; i++) {
      // Only use explicit drop position for the first file; subsequent files follow cursor
      await this.uploadFile(files[i], i === 0 ? insertPos : undefined);
    }
  }

  public openFilePicker(): void {
    if (this.destroyed || !this.editor.isEditable) return;
    this.fileInput.click();
  }

  public openPopover(): void {
    if (this.destroyed || !this.editor.isEditable) return;

    this.popoverOpen = true;
    this.popoverEl.hidden = false;

    const { from } = this.editor.state.selection;
    let rect: { left: number; right: number; top: number; bottom: number };
    try {
      rect = this.editor.view.coordsAtPos(from);
    } catch {
      const box = this.container.getBoundingClientRect();
      rect = { left: box.left + 24, right: box.left + 25, top: box.top + 40, bottom: box.top + 60 };
    }

    const virtualEl: VirtualElement = {
      contextElement: this.container,
      getBoundingClientRect: () => ({
        x: rect.left,
        y: rect.top,
        top: rect.top,
        bottom: rect.bottom,
        left: rect.left,
        right: rect.right,
        width: Math.max(1, rect.right - rect.left),
        height: Math.max(1, rect.bottom - rect.top),
        toJSON: () => ({}),
      }),
    };

    void computePosition(virtualEl, this.popoverEl, {
      strategy: 'absolute',
      placement: 'bottom-start',
      middleware: [offset(8), flip({ padding: 8 }), shift({ padding: 8 })],
    }).then(({ x, y }) => {
      if (this.destroyed || !this.popoverOpen) return;
      this.popoverEl.style.left = `${x}px`;
      this.popoverEl.style.top = `${y}px`;
    });
  }

  public closePopover(refocusEditor = false): void {
    if (!this.popoverOpen) return;
    this.popoverOpen = false;
    this.popoverEl.hidden = true;
    if (refocusEditor && !this.destroyed) {
      this.editor.commands.focus();
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.container.removeEventListener(OPEN_IMAGE_POPOVER_EVENT, this.handleOpenEvent);
    document.removeEventListener('mousedown', this.handleOutsideClick);
    document.removeEventListener('keydown', this.handleKeyDown);
    this.fileInput.remove();
    this.popoverEl.remove();
    this.toastEl.remove();
  }
}
