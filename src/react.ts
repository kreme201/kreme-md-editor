import {
  createElement,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import type { JSONContent } from '@tiptap/core';
import { KremeEditor } from './core/editor';
import type {
  KremeChangeEvent,
  KremeEditorInstance,
  KremeImageAttrs,
  KremeImageUploadHandler,
  KremeImageUploadResult,
  KremeTheme,
  SlashCommandItem,
} from './types';

export interface KremeMdEditorProps {
  /** Controlled Markdown value */
  value?: string;
  /** Initial uncontrolled Markdown value */
  defaultValue?: string;
  placeholder?: string;
  theme?: KremeTheme;
  readOnly?: boolean;
  autofocus?: boolean | 'start' | 'end';
  slashCommands?: boolean;
  slashItems?: SlashCommandItem[];
  bubbleMenu?: boolean;
  minHeight?: string;
  className?: string;
  style?: CSSProperties;
  /** Custom image upload handler (e.g. AJAX). Defaults to base64 Data URL when omitted. */
  onImageUpload?: KremeImageUploadHandler;
  onImageUploadError?: (error: Error, file: File) => void;
  onChange?: (markdown: string, detail: KremeChangeEvent) => void;
  onReady?: (editor: KremeEditorInstance) => void;
  onFocus?: () => void;
  onBlur?: () => void;
}

export interface KremeMdEditorRef {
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

export const KremeMdEditor = forwardRef<KremeMdEditorRef, KremeMdEditorProps>(
  function KremeMdEditor(props, ref) {
    const {
      value,
      defaultValue,
      placeholder,
      theme = 'light',
      readOnly = false,
      autofocus = false,
      slashCommands = true,
      slashItems,
      bubbleMenu = true,
      minHeight,
      className,
      style,
      onImageUpload,
      onImageUploadError,
      onChange,
      onReady,
      onFocus,
      onBlur,
    } = props;

    const hostRef = useRef<HTMLDivElement | null>(null);
    const editorRef = useRef<KremeEditor | null>(null);

    const callbacksRef = useRef({
      onImageUpload,
      onImageUploadError,
      onChange,
      onReady,
      onFocus,
      onBlur,
    });
    callbacksRef.current = {
      onImageUpload,
      onImageUploadError,
      onChange,
      onReady,
      onFocus,
      onBlur,
    };

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      const editor = new KremeEditor({
        element: host,
        value: value ?? defaultValue ?? '',
        placeholder,
        theme,
        editable: !readOnly,
        autofocus,
        slashCommands,
        slashItems,
        bubbleMenu,
        minHeight,
        onImageUpload: callbacksRef.current.onImageUpload
          ? (file) => callbacksRef.current.onImageUpload!(file)
          : undefined,
        onImageUploadError: (error, file) => {
          callbacksRef.current.onImageUploadError?.(error, file);
        },
        onChange: (detail) => {
          callbacksRef.current.onChange?.(detail.markdown, detail);
        },
        onReady: (instance) => {
          callbacksRef.current.onReady?.(instance);
        },
        onFocus: () => {
          callbacksRef.current.onFocus?.();
        },
        onBlur: () => {
          callbacksRef.current.onBlur?.();
        },
      });

      editorRef.current = editor;
      return () => {
        editor.destroy();
        editorRef.current = null;
      };
      // Mount/unmount lifecycle only; dynamic props are synced below without recreating the editor
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      const editor = editorRef.current;
      if (!editor || value === undefined) return;
      if (value !== editor.getMarkdown()) {
        editor.setMarkdown(value, { emitUpdate: false });
      }
    }, [value]);

    useEffect(() => {
      editorRef.current?.setTheme(theme);
    }, [theme]);

    useEffect(() => {
      editorRef.current?.setEditable(!readOnly);
    }, [readOnly]);

    useEffect(() => {
      editorRef.current?.setImageUploadHandler(
        onImageUpload ? (file) => callbacksRef.current.onImageUpload!(file) : undefined,
      );
    }, [onImageUpload]);

    useImperativeHandle(
      ref,
      () => ({
        getMarkdown: () => editorRef.current?.getMarkdown() ?? '',
        setMarkdown: (md, opts) => editorRef.current?.setMarkdown(md, opts),
        getHTML: () => editorRef.current?.getHTML() ?? '',
        getJSON: () => editorRef.current?.getJSON() ?? null,
        insertImage: (attrs) => editorRef.current?.insertImage(attrs),
        uploadImage: (file) => editorRef.current?.uploadImage(file) ?? Promise.resolve(),
        openImagePicker: () => editorRef.current?.openImagePicker(),
        focus: (pos) => editorRef.current?.focus(pos),
        blur: () => editorRef.current?.blur(),
        getEditor: () => editorRef.current,
      }),
      [],
    );

    return createElement('div', {
      ref: hostRef,
      className,
      style,
    });
  },
);

export interface UseKremeEditorOptions
  extends Omit<KremeMdEditorProps, 'className' | 'style'> {}

export function useKremeEditor(
  containerRef: RefObject<HTMLElement | null>,
  options: UseKremeEditorOptions = {},
): KremeEditor | null {
  const [editor, setEditor] = useState<KremeEditor | null>(null);
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const instance = new KremeEditor({
      element: el,
      value: options.value ?? options.defaultValue ?? '',
      placeholder: options.placeholder,
      theme: options.theme ?? 'light',
      editable: !(options.readOnly ?? false),
      autofocus: options.autofocus ?? false,
      slashCommands: options.slashCommands ?? true,
      slashItems: options.slashItems,
      bubbleMenu: options.bubbleMenu ?? true,
      minHeight: options.minHeight,
      onImageUpload: options.onImageUpload
        ? (file) => callbacksRef.current.onImageUpload!(file)
        : undefined,
      onImageUploadError: (error, file) => callbacksRef.current.onImageUploadError?.(error, file),
      onChange: (detail) => callbacksRef.current.onChange?.(detail.markdown, detail),
      onReady: (inst) => callbacksRef.current.onReady?.(inst),
      onFocus: () => callbacksRef.current.onFocus?.(),
      onBlur: () => callbacksRef.current.onBlur?.(),
    });

    setEditor(instance);
    return () => {
      instance.destroy();
      setEditor(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef]);

  return editor;
}

export type {
  KremeChangeEvent,
  KremeEditorInstance,
  KremeImageAttrs,
  KremeImageUploadHandler,
  KremeImageUploadResult,
  KremeTheme,
  SlashCommandItem,
};
