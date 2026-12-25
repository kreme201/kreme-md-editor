import { KremeEditor, type KremeTheme } from 'kreme-md-editor';
import 'kreme-md-editor/styles.css';
import { defineKremeEditor, type KremeMdEditorElement } from 'kreme-md-editor/web-component';

defineKremeEditor();

const INITIAL_MARKDOWN = `# kreme-md-editor

노션 스타일의 직관적인 편집 경험과 **모든 프론트엔드 프레임워크와의 유연한 연동성**을 위해 설계된 Markdown 에디터입니다.

## 핵심 기능

- 빈 줄에서 \`/\` 를 입력해 **슬래시 커맨드**로 블록을 빠르게 추가할 수 있습니다.
- 텍스트를 드래그하면 ==플로팅 툴바(Bubble Menu)==가 나타나 서식과 블록 타입을 즉시 변경할 수 있습니다.
- 마크다운 단축키(\`#\`, \`-\`, \`1.\`, \`>\` 등)와 한글 IME 입력을 자연스럽게 지원합니다.

## 할 일 목록

- [x] 프레임워크 독립 Vanilla TypeScript 코어 구현
- [x] Web Component (\`<kreme-md-editor>\`) 및 React / Vue 어댑터 제공
- [ ] 나만의 프로젝트에 적용해보기

> "좋은 에디터는 작성 흐름을 방해하지 않고, 어떤 프레임워크에서도 자연스럽게 녹아들어야 합니다."

\`\`\`ts
import { KremeEditor } from 'kreme-md-editor';
import 'kreme-md-editor/styles.css';

const editor = new KremeEditor({
  element: document.querySelector('#editor')!,
  value: '# Hello Notion-style Markdown',
  onChange: ({ markdown }) => console.log(markdown),
});
\`\`\`

---

링크 예시: [kreme-md-editor GitHub](https://github.com/kreme201/kreme-md-editor)`;

const appShell = document.getElementById('app') as HTMLDivElement;
const mountEl = document.getElementById('editor-mount') as HTMLDivElement;
const mdPane = document.getElementById('markdown-pane') as HTMLElement;
const mdTextarea = document.getElementById('markdown-output') as HTMLTextAreaElement;

const btnVanilla = document.getElementById('mode-vanilla') as HTMLButtonElement;
const btnWc = document.getElementById('mode-wc') as HTMLButtonElement;
const btnImageMode = document.getElementById('toggle-image-mode') as HTMLButtonElement;
const btnInsertImage = document.getElementById('insert-image') as HTMLButtonElement;
const btnReadOnly = document.getElementById('toggle-readonly') as HTMLButtonElement;
const btnToggleMd = document.getElementById('toggle-markdown') as HTMLButtonElement;
const btnTheme = document.getElementById('toggle-theme') as HTMLButtonElement;
const btnCopy = document.getElementById('copy-md') as HTMLButtonElement;
const btnApply = document.getElementById('apply-md') as HTMLButtonElement;

let mode: 'vanilla' | 'wc' = 'vanilla';
let theme: KremeTheme = 'light';
let readOnly = false;
let useAjaxUpload = false;
let currentMarkdown = INITIAL_MARKDOWN;

let vanillaEditor: KremeEditor | null = null;
let wcElement: KremeMdEditorElement | null = null;

async function mockAjaxUpload(file: File): Promise<{ src: string; alt: string }> {
  // Simulate an async AJAX upload and return an object URL in the local demo
  await new Promise((r) => setTimeout(r, 600));
  return {
    src: URL.createObjectURL(file),
    alt: `${file.name} (AJAX)`,
  };
}

function mountActiveEditor() {
  vanillaEditor?.destroy();
  vanillaEditor = null;
  wcElement?.remove();
  wcElement = null;
  mountEl.innerHTML = '';

  if (mode === 'vanilla') {
    vanillaEditor = new KremeEditor({
      element: mountEl,
      value: currentMarkdown,
      theme,
      editable: !readOnly,
      minHeight: '460px',
      onImageUpload: useAjaxUpload ? mockAjaxUpload : undefined,
      onChange: ({ markdown }) => {
        currentMarkdown = markdown;
        if (document.activeElement !== mdTextarea) {
          mdTextarea.value = markdown;
        }
      },
    });
    currentMarkdown = vanillaEditor.getMarkdown();
    mdTextarea.value = currentMarkdown;
  } else {
    const el = document.createElement('kreme-md-editor') as KremeMdEditorElement;
    el.setAttribute('theme', theme);
    el.setAttribute('min-height', '460px');
    if (readOnly) {
      el.setAttribute('readonly', '');
    }
    el.onImageUpload = useAjaxUpload ? mockAjaxUpload : undefined;
    el.value = currentMarkdown;
    el.addEventListener('change', (ev) => {
      const custom = ev as CustomEvent<{ markdown: string }>;
      currentMarkdown = custom.detail.markdown;
      if (document.activeElement !== mdTextarea) {
        mdTextarea.value = currentMarkdown;
      }
    });
    mountEl.appendChild(el);
    wcElement = el;
    currentMarkdown = el.getMarkdown();
    mdTextarea.value = currentMarkdown;
  }
}

btnVanilla.addEventListener('click', () => {
  if (mode === 'vanilla') return;
  mode = 'vanilla';
  btnVanilla.classList.add('is-active');
  btnWc.classList.remove('is-active');
  mountActiveEditor();
});

btnWc.addEventListener('click', () => {
  if (mode === 'wc') return;
  mode = 'wc';
  btnWc.classList.add('is-active');
  btnVanilla.classList.remove('is-active');
  mountActiveEditor();
});

btnImageMode.addEventListener('click', () => {
  useAjaxUpload = !useAjaxUpload;
  btnImageMode.textContent = useAjaxUpload ? '이미지: AJAX 콜백(Mock)' : '이미지: Base64 기본';
  btnImageMode.classList.toggle('is-active', useAjaxUpload);
  const handler = useAjaxUpload ? mockAjaxUpload : undefined;
  vanillaEditor?.setImageUploadHandler(handler);
  if (wcElement) {
    wcElement.onImageUpload = handler;
  }
});

btnInsertImage.addEventListener('click', () => {
  if (vanillaEditor) {
    vanillaEditor.openImagePicker();
  } else if (wcElement) {
    wcElement.openImagePicker();
  }
});

btnReadOnly.addEventListener('click', () => {
  readOnly = !readOnly;
  btnReadOnly.textContent = readOnly ? '읽기 전용' : '편집 가능';
  btnReadOnly.classList.toggle('is-active', readOnly);
  if (vanillaEditor) {
    vanillaEditor.setEditable(!readOnly);
  }
  if (wcElement) {
    wcElement.readOnly = readOnly;
  }
});

btnToggleMd.addEventListener('click', () => {
  const hidden = !mdPane.hidden;
  mdPane.hidden = hidden;
  btnToggleMd.classList.toggle('is-active', !hidden);
});

btnTheme.addEventListener('click', () => {
  theme = theme === 'light' ? 'dark' : 'light';
  appShell.dataset.theme = theme;
  btnTheme.textContent = theme === 'light' ? '다크 모드' : '라이트 모드';
  if (vanillaEditor) {
    vanillaEditor.setTheme(theme);
  }
  if (wcElement) {
    wcElement.theme = theme;
  }
});

btnApply.addEventListener('click', () => {
  currentMarkdown = mdTextarea.value;
  if (vanillaEditor) {
    vanillaEditor.setMarkdown(currentMarkdown, { emitUpdate: false });
  }
  if (wcElement) {
    wcElement.setMarkdown(currentMarkdown, { emitUpdate: false });
  }
});

btnCopy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentMarkdown);
    const prev = btnCopy.textContent;
    btnCopy.textContent = '복사됨!';
    setTimeout(() => {
      btnCopy.textContent = prev;
    }, 1200);
  } catch {
    mdTextarea.select();
  }
});

mountActiveEditor();
