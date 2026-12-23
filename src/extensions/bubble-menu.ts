import type { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { computePosition, flip, offset, shift, type VirtualElement } from '@floating-ui/dom';

interface TurnIntoOption {
  id: string;
  label: string;
  isActive: (editor: Editor) => boolean;
  apply: (editor: Editor) => void;
}

const TURN_INTO_OPTIONS: TurnIntoOption[] = [
  {
    id: 'paragraph',
    label: 'Text',
    isActive: (e) => e.isActive('paragraph') && !e.isActive('bulletList') && !e.isActive('orderedList') && !e.isActive('taskList') && !e.isActive('blockquote'),
    apply: (e) => e.chain().focus().setParagraph().run(),
  },
  {
    id: 'h1',
    label: 'Heading 1',
    isActive: (e) => e.isActive('heading', { level: 1 }),
    apply: (e) => e.chain().focus().toggleHeading({ level: 1 }).run(),
  },
  {
    id: 'h2',
    label: 'Heading 2',
    isActive: (e) => e.isActive('heading', { level: 2 }),
    apply: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    id: 'h3',
    label: 'Heading 3',
    isActive: (e) => e.isActive('heading', { level: 3 }),
    apply: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    id: 'todo',
    label: 'To-do list',
    isActive: (e) => e.isActive('taskList'),
    apply: (e) => e.chain().focus().toggleTaskList().run(),
  },
  {
    id: 'bullet',
    label: 'Bulleted list',
    isActive: (e) => e.isActive('bulletList'),
    apply: (e) => e.chain().focus().toggleBulletList().run(),
  },
  {
    id: 'ordered',
    label: 'Numbered list',
    isActive: (e) => e.isActive('orderedList'),
    apply: (e) => e.chain().focus().toggleOrderedList().run(),
  },
  {
    id: 'quote',
    label: 'Quote',
    isActive: (e) => e.isActive('blockquote'),
    apply: (e) => e.chain().focus().toggleBlockquote().run(),
  },
];

interface FormatAction {
  id: string;
  label: string;
  title: string;
  icon: string;
  isActive: (editor: Editor) => boolean;
  toggle: (editor: Editor) => void;
}

const FORMAT_ACTIONS: FormatAction[] = [
  {
    id: 'bold',
    label: 'Bold',
    title: 'Bold (⌘B)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/></svg>`,
    isActive: (e) => e.isActive('bold'),
    toggle: (e) => e.chain().focus().toggleBold().run(),
  },
  {
    id: 'italic',
    label: 'Italic',
    title: 'Italic (⌘I)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/></svg>`,
    isActive: (e) => e.isActive('italic'),
    toggle: (e) => e.chain().focus().toggleItalic().run(),
  },
  {
    id: 'underline',
    label: 'Underline',
    title: 'Underline (⌘U)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/></svg>`,
    isActive: (e) => e.isActive('underline'),
    toggle: (e) => e.chain().focus().toggleUnderline().run(),
  },
  {
    id: 'strike',
    label: 'Strikethrough',
    title: 'Strikethrough',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" x2="20" y1="12" y2="12"/></svg>`,
    isActive: (e) => e.isActive('strike'),
    toggle: (e) => e.chain().focus().toggleStrike().run(),
  },
  {
    id: 'code',
    label: 'Inline code',
    title: 'Code (⌘E)',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>`,
    isActive: (e) => e.isActive('code'),
    toggle: (e) => e.chain().focus().toggleCode().run(),
  },
  {
    id: 'highlight',
    label: 'Highlight',
    title: 'Highlight',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`,
    isActive: (e) => e.isActive('highlight'),
    toggle: (e) => e.chain().focus().toggleHighlight().run(),
  },
];

export class BubbleMenuController {
  private editor: Editor;
  private container: HTMLElement;
  private barEl: HTMLDivElement;
  private turnIntoBtn: HTMLButtonElement;
  private turnIntoLabel: HTMLSpanElement;
  private turnIntoDropdown: HTMLDivElement;
  private formatButtons = new Map<string, HTMLButtonElement>();
  private linkBtn: HTMLButtonElement;
  private linkPopover: HTMLDivElement;
  private linkInput: HTMLInputElement;
  private unlinkBtn: HTMLButtonElement;

  private visible = false;
  private turnIntoOpen = false;
  private linkMode = false;
  private destroyed = false;

  private readonly onEditorUpdate: () => void;
  private readonly onEditorBlur: ({ event }: { event: FocusEvent }) => void;
  private readonly onWindowScrollOrResize: () => void;

  constructor(editor: Editor, container: HTMLElement) {
    this.editor = editor;
    this.container = container;

    this.barEl = document.createElement('div');
    this.barEl.className = 'kreme-bubble-menu';
    this.barEl.setAttribute('role', 'toolbar');
    this.barEl.setAttribute('aria-label', 'Formatting toolbar');
    this.barEl.hidden = true;

    // 1. Turn into selector
    const turnIntoWrap = document.createElement('div');
    turnIntoWrap.className = 'kreme-bubble-dropdown-wrap';

    this.turnIntoBtn = document.createElement('button');
    this.turnIntoBtn.type = 'button';
    this.turnIntoBtn.className = 'kreme-bubble-btn kreme-bubble-turn-into';
    this.turnIntoBtn.title = 'Turn into';

    this.turnIntoLabel = document.createElement('span');
    this.turnIntoLabel.textContent = 'Text';

    const chevron = document.createElement('span');
    chevron.className = 'kreme-bubble-chevron';
    chevron.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;

    this.turnIntoBtn.appendChild(this.turnIntoLabel);
    this.turnIntoBtn.appendChild(chevron);
    this.turnIntoBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.toggleTurnInto(!this.turnIntoOpen);
    });

    this.turnIntoDropdown = document.createElement('div');
    this.turnIntoDropdown.className = 'kreme-bubble-dropdown';
    this.turnIntoDropdown.hidden = true;

    for (const opt of TURN_INTO_OPTIONS) {
      const optBtn = document.createElement('button');
      optBtn.type = 'button';
      optBtn.className = 'kreme-bubble-dropdown-item';
      optBtn.dataset.optionId = opt.id;
      optBtn.textContent = opt.label;
      optBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        opt.apply(this.editor);
        this.toggleTurnInto(false);
        this.update();
      });
      this.turnIntoDropdown.appendChild(optBtn);
    }

    turnIntoWrap.appendChild(this.turnIntoBtn);
    turnIntoWrap.appendChild(this.turnIntoDropdown);
    this.barEl.appendChild(turnIntoWrap);

    this.barEl.appendChild(this.createDivider());

    // 2. Inline format buttons
    for (const action of FORMAT_ACTIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kreme-bubble-btn kreme-bubble-icon-btn';
      btn.title = action.title;
      btn.setAttribute('aria-label', action.label);
      btn.innerHTML = action.icon;
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this.toggleTurnInto(false);
        action.toggle(this.editor);
        this.update();
      });
      this.formatButtons.set(action.id, btn);
      this.barEl.appendChild(btn);
    }

    this.barEl.appendChild(this.createDivider());

    // 3. Link button & inline URL bar
    this.linkBtn = document.createElement('button');
    this.linkBtn.type = 'button';
    this.linkBtn.className = 'kreme-bubble-btn kreme-bubble-icon-btn';
    this.linkBtn.title = 'Link';
    this.linkBtn.setAttribute('aria-label', 'Link');
    this.linkBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
    this.linkBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.openLinkEditor();
    });
    this.barEl.appendChild(this.linkBtn);

    // Inline link input bar (shown in place of toolbar buttons while editing a link)
    this.linkPopover = document.createElement('div');
    this.linkPopover.className = 'kreme-bubble-link-form';
    this.linkPopover.hidden = true;

    this.linkInput = document.createElement('input');
    this.linkInput.type = 'url';
    this.linkInput.className = 'kreme-bubble-link-input';
    this.linkInput.placeholder = 'https://example.com';
    this.linkInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.applyLink();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.closeLinkEditor(true);
      }
    });

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'kreme-bubble-btn kreme-bubble-link-apply';
    applyBtn.textContent = '적용';
    applyBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.applyLink();
    });

    this.unlinkBtn = document.createElement('button');
    this.unlinkBtn.type = 'button';
    this.unlinkBtn.className = 'kreme-bubble-btn kreme-bubble-icon-btn';
    this.unlinkBtn.title = 'Remove link';
    this.unlinkBtn.setAttribute('aria-label', 'Remove link');
    this.unlinkBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
    this.unlinkBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.editor.chain().focus().unsetLink().run();
      this.closeLinkEditor(true);
      this.update();
    });

    this.linkPopover.appendChild(this.linkInput);
    this.linkPopover.appendChild(applyBtn);
    this.linkPopover.appendChild(this.unlinkBtn);
    this.barEl.appendChild(this.linkPopover);

    this.container.appendChild(this.barEl);

    this.onEditorUpdate = () => this.update();
    this.onEditorBlur = ({ event }) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (nextTarget && this.barEl.contains(nextTarget)) {
        return;
      }
      this.hide();
    };
    this.onWindowScrollOrResize = () => {
      if (this.visible) {
        this.position();
      }
    };

    this.editor.on('selectionUpdate', this.onEditorUpdate);
    this.editor.on('transaction', this.onEditorUpdate);
    this.editor.on('blur', this.onEditorBlur);
    window.addEventListener('resize', this.onWindowScrollOrResize, { passive: true });
    window.addEventListener('scroll', this.onWindowScrollOrResize, { passive: true, capture: true });
  }

  private createDivider(): HTMLSpanElement {
    const div = document.createElement('span');
    div.className = 'kreme-bubble-divider';
    return div;
  }

  private toggleTurnInto(open: boolean) {
    this.turnIntoOpen = open;
    this.turnIntoDropdown.hidden = !open;
  }

  private openLinkEditor() {
    this.toggleTurnInto(false);
    this.linkMode = true;
    const currentHref = String(this.editor.getAttributes('link').href ?? '');
    this.linkInput.value = currentHref;
    this.unlinkBtn.hidden = !currentHref;
    this.barEl.classList.add('is-link-mode');
    this.linkPopover.hidden = false;
    this.linkInput.focus();
    this.linkInput.select();
    this.position();
  }

  private closeLinkEditor(refocusEditor = false) {
    this.linkMode = false;
    this.barEl.classList.remove('is-link-mode');
    this.linkPopover.hidden = true;
    if (refocusEditor) {
      this.editor.commands.focus();
    }
  }

  private applyLink() {
    const raw = this.linkInput.value.trim();
    if (!raw) {
      this.editor.chain().focus().unsetLink().run();
    } else {
      const href = /^https?:\/\/|^mailto:|^tel:|^\//i.test(raw) ? raw : `https://${raw}`;
      this.editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
    }
    this.closeLinkEditor(true);
    this.update();
  }

  private shouldShow(): boolean {
    if (this.destroyed || !this.editor.isEditable) return false;
    if (this.linkMode) return true;

    const { selection } = this.editor.state;
    if (selection.empty) return false;
    if (!(selection instanceof TextSelection)) return false;
    if (this.editor.isActive('codeBlock')) return false;

    const selectedText = this.editor.state.doc.textBetween(selection.from, selection.to, ' ');
    return selectedText.trim().length > 0;
  }

  private syncStates() {
    const activeTurn = TURN_INTO_OPTIONS.find((opt) => opt.isActive(this.editor)) ?? TURN_INTO_OPTIONS[0];
    this.turnIntoLabel.textContent = activeTurn.label;

    const items = this.turnIntoDropdown.querySelectorAll('.kreme-bubble-dropdown-item');
    items.forEach((el) => {
      const id = (el as HTMLElement).dataset.optionId;
      el.classList.toggle('is-active', id === activeTurn.id);
    });

    for (const action of FORMAT_ACTIONS) {
      const btn = this.formatButtons.get(action.id);
      if (btn) {
        const active = action.isActive(this.editor);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }

    const linkActive = this.editor.isActive('link');
    this.linkBtn.classList.toggle('is-active', linkActive);
    this.linkBtn.setAttribute('aria-pressed', linkActive ? 'true' : 'false');
  }

  private position() {
    if (!this.visible || this.destroyed) return;
    const { from, to } = this.editor.state.selection;
    let startCoords: { left: number; right: number; top: number; bottom: number };
    let endCoords: { left: number; right: number; top: number; bottom: number };

    try {
      startCoords = this.editor.view.coordsAtPos(from);
      endCoords = this.editor.view.coordsAtPos(to);
    } catch {
      return;
    }

    const left = Math.min(startCoords.left, endCoords.left);
    const right = Math.max(startCoords.right, endCoords.right);
    const top = Math.min(startCoords.top, endCoords.top);
    const bottom = Math.max(startCoords.bottom, endCoords.bottom);
    const width = Math.max(1, right - left);
    const height = Math.max(1, bottom - top);

    const virtualEl: VirtualElement = {
      contextElement: this.container,
      getBoundingClientRect: () => ({
        x: left,
        y: top,
        top,
        bottom,
        left,
        right,
        width,
        height,
        toJSON: () => ({}),
      }),
    };

    void computePosition(virtualEl, this.barEl, {
      strategy: 'absolute',
      placement: 'top',
      middleware: [
        offset(10),
        flip({ padding: 8 }),
        shift({ padding: 8 }),
      ],
    }).then(({ x, y }) => {
      if (this.destroyed || !this.visible) return;
      this.barEl.style.left = `${x}px`;
      this.barEl.style.top = `${y}px`;
    });
  }

  public update() {
    if (this.destroyed) return;
    if (!this.shouldShow()) {
      this.hide();
      return;
    }

    this.visible = true;
    this.barEl.hidden = false;
    this.syncStates();
    this.position();
  }

  public hide() {
    if (!this.visible && !this.linkMode && !this.turnIntoOpen) return;
    this.visible = false;
    this.barEl.hidden = true;
    this.toggleTurnInto(false);
    this.closeLinkEditor(false);
  }

  public destroy() {
    this.destroyed = true;
    this.editor.off('selectionUpdate', this.onEditorUpdate);
    this.editor.off('transaction', this.onEditorUpdate);
    this.editor.off('blur', this.onEditorBlur);
    window.removeEventListener('resize', this.onWindowScrollOrResize);
    window.removeEventListener('scroll', this.onWindowScrollOrResize, true);
    this.barEl.remove();
  }
}
