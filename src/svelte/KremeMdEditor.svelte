<script lang="ts">
  import { kremeEditor } from 'kreme-md-editor/svelte';
  import type {
    KremeChangeEvent,
    KremeEditor,
    KremeEditorInstance,
    KremeTheme,
    SlashCommandItem,
  } from 'kreme-md-editor';

  export let value = '';
  export let placeholder: string | undefined = undefined;
  export let theme: KremeTheme = 'light';
  export let readOnly = false;
  export let autofocus: boolean | 'start' | 'end' = false;
  export let slashCommands = true;
  export let slashItems: SlashCommandItem[] | undefined = undefined;
  export let bubbleMenu = true;
  export let minHeight: string | undefined = undefined;
  export let onChange: ((markdown: string, detail: KremeChangeEvent) => void) | undefined =
    undefined;
  export let onReady: ((editor: KremeEditorInstance) => void) | undefined = undefined;
  export let onFocus: (() => void) | undefined = undefined;
  export let onBlur: (() => void) | undefined = undefined;

  let editorInstance: KremeEditor | null = null;

  export function getMarkdown(): string {
    return editorInstance?.getMarkdown() ?? value;
  }

  export function setMarkdown(markdown: string, options?: { emitUpdate?: boolean }): void {
    value = markdown;
    editorInstance?.setMarkdown(markdown, options);
  }

  export function getHTML(): string {
    return editorInstance?.getHTML() ?? '';
  }

  export function getJSON() {
    return editorInstance?.getJSON() ?? null;
  }

  export function focus(position?: 'start' | 'end' | boolean): void {
    editorInstance?.focus(position);
  }

  export function blur(): void {
    editorInstance?.blur();
  }

  export function getEditor(): KremeEditor | null {
    return editorInstance;
  }

  function handleChange(markdown: string, detail: KremeChangeEvent) {
    value = markdown;
    onChange?.(markdown, detail);
  }

  function handleReady(instance: KremeEditorInstance) {
    editorInstance = instance as KremeEditor;
    onReady?.(instance);
  }
</script>

<div
  use:kremeEditor={{
    value,
    placeholder,
    theme,
    readOnly,
    autofocus,
    slashCommands,
    slashItems,
    bubbleMenu,
    minHeight,
    onChange: handleChange,
    onReady: handleReady,
    onFocus,
    onBlur,
  }}
  {...$$restProps}
></div>
