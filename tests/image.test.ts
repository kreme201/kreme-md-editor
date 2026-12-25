import { describe, expect, it, vi, afterEach } from 'vitest';
import { KremeEditor, DEFAULT_SLASH_ITEMS } from '../src';
import { OPEN_IMAGE_POPOVER_EVENT } from '../src/extensions/image-upload';
import {
  defineKremeEditor,
  type KremeMdEditorElement,
  type KremeWebComponentImageUploadDetail,
} from '../src/web-component';

function createPngFile(name = 'sample.png'): File {
  const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  return new File([bytes], name, { type: 'image/png' });
}

describe('Image insertion & upload', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('embeds image as base64 Data URL by default when onImageUpload is omitted', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const editor = new KremeEditor({ element: host, value: '' });
    const file = createPngFile('inline.png');

    await editor.uploadImage(file);

    const md = editor.getMarkdown();
    expect(md).toMatch(/^!\[inline\.png\]\(data:image\/png;base64,[A-Za-z0-9+/=]+\)$/);
    expect(host.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/png;base64,/);

    editor.destroy();
  });

  it('uses custom async onImageUpload callback (string and object results) and handles errors', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const onError = vi.fn();
    const ajaxUpload = vi.fn(async (file: File) => `https://cdn.example.com/uploads/${file.name}`);

    const editor = new KremeEditor({
      element: host,
      value: '',
      onImageUpload: ajaxUpload,
      onImageUploadError: onError,
    });

    await editor.uploadImage(createPngFile('hero.png'));
    expect(ajaxUpload).toHaveBeenCalledTimes(1);
    expect(editor.getMarkdown()).toBe('![hero.png](https://cdn.example.com/uploads/hero.png)');

    // Object result with custom alt and title
    editor.setImageUploadHandler(async () => ({
      src: 'https://cdn.example.com/uploads/custom.webp',
      alt: 'Architecture diagram',
      title: 'v1',
    }));
    editor.setMarkdown('');
    await editor.uploadImage(createPngFile('raw.webp'));
    expect(editor.getMarkdown()).toBe(
      '![Architecture diagram](https://cdn.example.com/uploads/custom.webp "v1")',
    );

    // Returning null cancels insertion
    editor.setImageUploadHandler(async () => null);
    editor.setMarkdown('Keep me');
    await editor.uploadImage(createPngFile('ignored.png'));
    expect(editor.getMarkdown()).toBe('Keep me');

    // Error callback & event emission
    const eventErrorSpy = vi.fn();
    editor.on('image-upload-error', eventErrorSpy);
    editor.setImageUploadHandler(async () => {
      throw new Error('Upload failed 500');
    });
    const badFile = createPngFile('fail.png');
    await editor.uploadImage(badFile);

    expect(onError).toHaveBeenCalledWith(expect.any(Error), badFile);
    expect(eventErrorSpy).toHaveBeenCalledWith({ error: expect.any(Error), file: badFile });

    editor.destroy();
  });

  it('round-trips both remote and base64 Data URL markdown images', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const initial = [
      '![remote](https://example.com/a.png)',
      '',
      '![inline](data:image/png;base64,iVBORw0KGgo=)',
    ].join('\n');

    const editor = new KremeEditor({ element: host, value: initial });
    expect(editor.getMarkdown()).toBe(initial);

    editor.destroy();
  });

  it('includes Image item in DEFAULT_SLASH_ITEMS and opens image popover on request event', () => {
    const imageItem = DEFAULT_SLASH_ITEMS.find((item) => item.id === 'image');
    expect(imageItem).toBeDefined();
    expect(imageItem?.keywords).toContain('이미지');
    expect(imageItem?.keywords).toContain('image');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new KremeEditor({ element: host, value: '' });

    const popover = host.querySelector('.kreme-image-popover') as HTMLDivElement;
    expect(popover).not.toBeNull();
    expect(popover.hidden).toBe(true);

    editor.tiptap.view.dom.dispatchEvent(new CustomEvent(OPEN_IMAGE_POPOVER_EVENT, { bubbles: true }));
    expect(popover.hidden).toBe(false);

    editor.destroy();
  });

  it('supports cancelable image-upload CustomEvent and base64 fallback on <kreme-md-editor>', async () => {
    defineKremeEditor();

    const el = document.createElement('kreme-md-editor') as KremeMdEditorElement;
    document.body.appendChild(el);

    // 1. Default base64 Data URL when no listener prevents default
    await el.uploadImage(createPngFile('default.png'));
    expect(el.getMarkdown()).toMatch(/^!\[default\.png\]\(data:image\/png;base64,/);

    // 2. Intercept via cancelable 'image-upload' CustomEvent (AJAX pattern)
    el.setMarkdown('');
    el.addEventListener('image-upload', (event) => {
      event.preventDefault();
      const { file, insert } = (event as CustomEvent<KremeWebComponentImageUploadDetail>).detail;
      insert(`https://ajax.example.com/${file.name}`);
    });

    await el.uploadImage(createPngFile('ajax.png'));
    expect(el.getMarkdown()).toBe('![ajax.png](https://ajax.example.com/ajax.png)');

    el.remove();
  });
});
