import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from 'vue';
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

export const KremeMdEditor = defineComponent({
  name: 'KremeMdEditor',
  props: {
    modelValue: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: undefined,
    },
    theme: {
      type: String as PropType<KremeTheme>,
      default: 'light',
    },
    readOnly: {
      type: Boolean,
      default: false,
    },
    autofocus: {
      type: [Boolean, String] as PropType<boolean | 'start' | 'end'>,
      default: false,
    },
    slashCommands: {
      type: Boolean,
      default: true,
    },
    slashItems: {
      type: Array as PropType<SlashCommandItem[]>,
      default: undefined,
    },
    bubbleMenu: {
      type: Boolean,
      default: true,
    },
    minHeight: {
      type: String,
      default: undefined,
    },
    onImageUpload: {
      type: Function as PropType<KremeImageUploadHandler>,
      default: undefined,
    },
  },
  emits: {
    'update:modelValue': (_markdown: string) => true,
    change: (_detail: KremeChangeEvent) => true,
    ready: (_editor: KremeEditorInstance) => true,
    focus: () => true,
    blur: () => true,
    'image-upload-error': (_detail: KremeImageUploadErrorEvent) => true,
  },
  setup(props, { emit, expose }) {
    const hostRef = ref<HTMLDivElement | null>(null);
    let editor: KremeEditor | null = null;

    onMounted(() => {
      if (!hostRef.value) return;

      editor = new KremeEditor({
        element: hostRef.value,
        value: props.modelValue,
        placeholder: props.placeholder,
        theme: props.theme,
        editable: !props.readOnly,
        autofocus: props.autofocus,
        slashCommands: props.slashCommands,
        slashItems: props.slashItems,
        bubbleMenu: props.bubbleMenu,
        minHeight: props.minHeight,
        onImageUpload: props.onImageUpload,
        onImageUploadError: (error, file) => {
          emit('image-upload-error', { error, file });
        },
        onChange: (detail) => {
          emit('update:modelValue', detail.markdown);
          emit('change', detail);
        },
        onReady: (instance) => {
          emit('ready', instance);
        },
        onFocus: () => {
          emit('focus');
        },
        onBlur: () => {
          emit('blur');
        },
      });
    });

    watch(
      () => props.modelValue,
      (next) => {
        if (!editor) return;
        if (next !== editor.getMarkdown()) {
          editor.setMarkdown(next, { emitUpdate: false });
        }
      },
    );

    watch(
      () => props.theme,
      (next) => {
        editor?.setTheme(next);
      },
    );

    watch(
      () => props.readOnly,
      (next) => {
        editor?.setEditable(!next);
      },
    );

    watch(
      () => props.onImageUpload,
      (next) => {
        editor?.setImageUploadHandler(next);
      },
    );

    onBeforeUnmount(() => {
      editor?.destroy();
      editor = null;
    });

    expose({
      getMarkdown: () => editor?.getMarkdown() ?? '',
      setMarkdown: (markdown: string, options?: { emitUpdate?: boolean }) =>
        editor?.setMarkdown(markdown, options),
      getHTML: () => editor?.getHTML() ?? '',
      getJSON: () => editor?.getJSON() ?? null,
      insertImage: (attrs: KremeImageAttrs) => editor?.insertImage(attrs),
      uploadImage: (file: File) => editor?.uploadImage(file) ?? Promise.resolve(),
      openImagePicker: () => editor?.openImagePicker(),
      focus: (position?: 'start' | 'end' | boolean) => editor?.focus(position),
      blur: () => editor?.blur(),
      getEditor: () => editor,
    });

    return () => h('div', { ref: hostRef });
  },
});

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
