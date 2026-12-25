import { Extension, type Editor, type Range } from '@tiptap/core';
import Suggestion, { type SuggestionProps, type SuggestionKeyDownProps } from '@tiptap/suggestion';
import { computePosition, flip, offset, shift, type VirtualElement } from '@floating-ui/dom';
import { OPEN_IMAGE_POPOVER_EVENT } from './image-upload';
import type { SlashCommandItem } from '../types';

export const DEFAULT_SLASH_ITEMS: SlashCommandItem[] = [
  {
    id: 'text',
    title: 'Text',
    description: '일반 텍스트 블록으로 작성합니다.',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/></svg>`,
    keywords: ['text', 'paragraph', 'p', '텍스트', '문단', '본문'],
    group: 'Basic blocks',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setParagraph().run();
    },
  },
  {
    id: 'heading1',
    title: 'Heading 1',
    description: '큰 섹션 제목',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="m17 12 3-2v8"/></svg>`,
    keywords: ['h1', 'heading1', 'title', '#', '제목', '제목1', '대제목'],
    group: 'Basic blocks',
    shortcut: '#',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 1 }).run();
    },
  },
  {
    id: 'heading2',
    title: 'Heading 2',
    description: '중간 섹션 제목',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M21 18h-4c0-4 4-3 4-6 0-1.5-2-2.5-4-1"/></svg>`,
    keywords: ['h2', 'heading2', 'subtitle', '##', '제목', '제목2', '중제목'],
    group: 'Basic blocks',
    shortcut: '##',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 2 }).run();
    },
  },
  {
    id: 'heading3',
    title: 'Heading 3',
    description: '작은 섹션 제목',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h8"/><path d="M4 18V6"/><path d="M12 18V6"/><path d="M17.5 10.5c1.7-1 3.5 0 3.5 1.5a2 2 0 0 1-2 2"/><path d="M17 17.5c2 1.5 4 .3 4-1.5a2 2 0 0 0-2-2"/></svg>`,
    keywords: ['h3', 'heading3', '###', '제목', '제목3', '소제목'],
    group: 'Basic blocks',
    shortcut: '###',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setNode('heading', { level: 3 }).run();
    },
  },
  {
    id: 'todo',
    title: 'To-do list',
    description: '체크박스로 할 일을 추적합니다.',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="m9 12 2 2 4-4"/></svg>`,
    keywords: ['todo', 'task', 'checkbox', 'check', '[]', '할일', '체크', '체크리스트'],
    group: 'Basic blocks',
    shortcut: '[]',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleTaskList().run();
    },
  },
  {
    id: 'bulletList',
    title: 'Bulleted list',
    description: '간단한 글머리 기호 목록',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" x2="20" y1="6" y2="6"/><line x1="9" x2="20" y1="12" y2="12"/><line x1="9" x2="20" y1="18" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>`,
    keywords: ['bullet', 'ul', 'list', '-', '목록', '글머리', '불릿'],
    group: 'Basic blocks',
    shortcut: '-',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    id: 'orderedList',
    title: 'Numbered list',
    description: '순서가 있는 번호 목록',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" x2="21" y1="6" y2="6"/><line x1="10" x2="21" y1="12" y2="12"/><line x1="10" x2="21" y1="18" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg>`,
    keywords: ['number', 'ordered', 'ol', '1.', '번호', '숫자', '순서'],
    group: 'Basic blocks',
    shortcut: '1.',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    id: 'quote',
    title: 'Quote',
    description: '인용구 또는 강조 문단',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V21z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>`,
    keywords: ['quote', 'blockquote', '>', '인용', '인용구'],
    group: 'Basic blocks',
    shortcut: '>',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    id: 'codeBlock',
    title: 'Code block',
    description: '코드 스니펫 블록',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    keywords: ['code', 'codeblock', 'pre', '```', '코드', '코드블록'],
    group: 'Basic blocks',
    shortcut: '```',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  {
    id: 'divider',
    title: 'Divider',
    description: '콘텐츠를 시각적으로 구분합니다.',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" x2="21" y1="12" y2="12"/></svg>`,
    keywords: ['divider', 'hr', 'line', '---', '구분선', '선'],
    group: 'Basic blocks',
    shortcut: '---',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
  {
    id: 'image',
    title: 'Image',
    description: '이미지 파일 업로드 또는 URL 삽입',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>`,
    keywords: ['image', 'img', 'photo', 'picture', 'upload', '이미지', '사진', '그림', '업로드'],
    group: 'Media',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      editor.view.dom.dispatchEvent(new CustomEvent(OPEN_IMAGE_POPOVER_EVENT, { bubbles: true }));
    },
  },
];

function filterSlashItems(items: SlashCommandItem[], query: string): SlashCommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;

  return items.filter((item) => {
    if (item.title.toLowerCase().includes(q)) return true;
    if (item.description.toLowerCase().includes(q)) return true;
    return item.keywords.some((kw) => kw.toLowerCase().includes(q));
  });
}

export interface SlashCommandExtensionOptions {
  items: SlashCommandItem[];
  container: HTMLElement;
}

export function createSlashCommandExtension(options: SlashCommandExtensionOptions) {
  return Extension.create({
    name: 'kremeSlashCommand',

    addProseMirrorPlugins() {
      return [
        Suggestion<SlashCommandItem>({
          editor: this.editor,
          char: '/',
          allowSpaces: false,
          startOfLine: false,
          allow: ({ state }) => {
            const parent = state.selection.$from.parent;
            return !parent.type.spec.code;
          },
          items: ({ query }) => filterSlashItems(options.items, query),
          command: ({ editor, range, props }: { editor: Editor; range: Range; props: SlashCommandItem }) => {
            props.command({ editor, range });
          },
          render: () => {
            let menuEl: HTMLDivElement | null = null;
            let selectedIndex = 0;
            let currentProps: SuggestionProps<SlashCommandItem> | null = null;

            const updatePosition = (clientRect?: (() => DOMRect | null) | null) => {
              if (!menuEl || !clientRect) return;
              const rect = clientRect();
              if (!rect) return;

              const virtualEl: VirtualElement = {
                getBoundingClientRect: () => rect,
                contextElement: options.container,
              };

              void computePosition(virtualEl, menuEl, {
                strategy: 'absolute',
                placement: 'bottom-start',
                middleware: [
                  offset(8),
                  flip({ padding: 8 }),
                  shift({ padding: 8 }),
                ],
              }).then(({ x, y }) => {
                if (!menuEl) return;
                menuEl.style.left = `${x}px`;
                menuEl.style.top = `${y}px`;
              });
            };

            const selectItem = (index: number) => {
              if (!currentProps) return;
              const item = currentProps.items[index];
              if (!item) return;
              currentProps.command(item);
            };

            const renderItems = () => {
              if (!menuEl || !currentProps) return;
              const { items } = currentProps;
              menuEl.innerHTML = '';

              if (items.length === 0) {
                const empty = document.createElement('div');
                empty.className = 'kreme-slash-empty';
                empty.textContent = '일치하는 블록이 없습니다';
                menuEl.appendChild(empty);
                return;
              }

              if (selectedIndex >= items.length) {
                selectedIndex = 0;
              }

              const header = document.createElement('div');
              header.className = 'kreme-slash-header';
              header.textContent = items[0]?.group ?? 'Blocks';
              menuEl.appendChild(header);

              const list = document.createElement('div');
              list.className = 'kreme-slash-list';
              list.setAttribute('role', 'listbox');

              items.forEach((item, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `kreme-slash-item${idx === selectedIndex ? ' is-selected' : ''}`;
                btn.setAttribute('role', 'option');
                btn.setAttribute('aria-selected', idx === selectedIndex ? 'true' : 'false');

                const iconWrap = document.createElement('span');
                iconWrap.className = 'kreme-slash-icon';
                iconWrap.innerHTML = item.icon;

                const meta = document.createElement('span');
                meta.className = 'kreme-slash-meta';

                const title = document.createElement('span');
                title.className = 'kreme-slash-title';
                title.textContent = item.title;

                const desc = document.createElement('span');
                desc.className = 'kreme-slash-desc';
                desc.textContent = item.description;

                meta.appendChild(title);
                meta.appendChild(desc);

                btn.appendChild(iconWrap);
                btn.appendChild(meta);

                if (item.shortcut) {
                  const kbd = document.createElement('span');
                  kbd.className = 'kreme-slash-shortcut';
                  kbd.textContent = item.shortcut;
                  btn.appendChild(kbd);
                }

                btn.addEventListener('mouseenter', () => {
                  if (selectedIndex === idx) return;
                  selectedIndex = idx;
                  const children = list.querySelectorAll('.kreme-slash-item');
                  children.forEach((el, cIdx) => {
                    el.classList.toggle('is-selected', cIdx === selectedIndex);
                    el.setAttribute('aria-selected', cIdx === selectedIndex ? 'true' : 'false');
                  });
                });

                btn.addEventListener('mousedown', (e) => {
                  e.preventDefault();
                  selectItem(idx);
                });

                list.appendChild(btn);
              });

              menuEl.appendChild(list);

              const activeEl = list.querySelector('.kreme-slash-item.is-selected') as HTMLElement | null;
              activeEl?.scrollIntoView?.({ block: 'nearest' });
            };

            const destroyMenu = () => {
              if (menuEl) {
                menuEl.remove();
                menuEl = null;
              }
              currentProps = null;
              selectedIndex = 0;
            };

            return {
              onStart: (props: SuggestionProps<SlashCommandItem>) => {
                currentProps = props;
                selectedIndex = 0;

                menuEl = document.createElement('div');
                menuEl.className = 'kreme-slash-menu';
                options.container.appendChild(menuEl);

                renderItems();
                updatePosition(props.clientRect);
              },

              onUpdate: (props: SuggestionProps<SlashCommandItem>) => {
                currentProps = props;
                selectedIndex = 0;
                renderItems();
                updatePosition(props.clientRect);
              },

              onKeyDown: ({ event }: SuggestionKeyDownProps) => {
                if (!currentProps || !menuEl) return false;

                if (event.key === 'Escape') {
                  destroyMenu();
                  return true;
                }

                const count = currentProps.items.length;
                if (count === 0) return false;

                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  selectedIndex = (selectedIndex + 1) % count;
                  renderItems();
                  return true;
                }

                if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  selectedIndex = (selectedIndex - 1 + count) % count;
                  renderItems();
                  return true;
                }

                if (event.key === 'Enter') {
                  event.preventDefault();
                  selectItem(selectedIndex);
                  return true;
                }

                return false;
              },

              onExit: () => {
                destroyMenu();
              },
            };
          },
        }),
      ];
    },
  });
}
