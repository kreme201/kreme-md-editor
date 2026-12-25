# kreme-md-editor

**노션(Notion) 스타일**의 편집 경험과 **모든 프론트엔드 프레임워크와의 높은 연동성**을 목표로 만든 Markdown 에디터입니다.

Tiptap / ProseMirror 기반의 프레임워크 독립 코어를 중심으로, **Vanilla JS/TS**, **Web Component (`<kreme-md-editor>`)**, **React**, **Vue 3**, **Svelte 4/5** 어댑터를 단일 패키지의 Subpath Exports로 제공합니다.

<p align="center">
  <img src="https://raw.githubusercontent.com/kreme201/kreme-md-editor/main/docs/demo.gif" alt="kreme-md-editor demo" width="100%" />
</p>

## 주요 특징

- **Notion 스타일 UX**
  - **슬래시 커맨드 (`/`)**: 빈 줄에서 `/`를 입력해 제목, 할 일 목록, 글머리/번호 목록, 인용구, 코드 블록, 구분선, **이미지**를 빠르게 삽입할 수 있습니다. (한국어·영어 키워드 검색 지원)
  - **이미지 등록 (기본 Base64 + AJAX 커스텀 콜백)**: `/image` 팝오버, 드래그 앤 드롭, 클립보드 붙여넣기(`⌘V`)를 지원합니다. 별도 설정 없이 기본으로 Data URL(base64)이 삽입되며, `onImageUpload` 콜백으로 서버 AJAX 업로드 URL을 반환할 수 있습니다.
  - **플로팅 툴바 (Bubble Menu)**: 텍스트를 선택하면 블록 변환(`Turn into`), 굵게, 기울임, 밑줄, 취소선, 인라인 코드, 하이라이트, 링크 편집 UI가 나타납니다.
  - **마크다운 단축키**: `#`, `##`, `-`, `1.`, `>`, ```` ``` ```` 등 실시간 마크다운 입력과 한글 IME를 안정적으로 지원합니다.
- **프레임워크 비종속 설계**
  - `kreme-md-editor` — Vanilla TypeScript / JavaScript 코어
  - `kreme-md-editor/web-component` — Shadow DOM 기반 `<kreme-md-editor>` 커스텀 엘리먼트 (Svelte, Angular, Solid, HTMX, 일반 HTML 등 모든 환경에서 즉시 사용)
  - `kreme-md-editor/react` — React 18/19 컴포넌트 (`<KremeMdEditor />`) 및 `useKremeEditor` 훅
  - `kreme-md-editor/vue` — Vue 3 컴포넌트 (`v-model` 양방향 바인딩 지원)
  - `kreme-md-editor/svelte` — Svelte 4/5 Action (`use:kremeEditor`) 및 Store (`createKremeStore`)
  - `kreme-md-editor/svelte/KremeMdEditor.svelte` — Svelte 컴포넌트 (`bind:value` 양방향 바인딩 지원)
- **양방향 Markdown I/O & 테마 커스터마이징**
  - `getMarkdown()` / `setMarkdown()`으로 GFM(체크리스트, 코드 펜스, 인용, `==하이라이트==` 포함)을 깔끔하게 변환합니다.
  - `light` / `dark` / `auto` 테마와 `--kreme-*` CSS 변수를 제공합니다.

---

## 설치

```bash
npm install kreme-md-editor
```

---

## 프레임워크별 사용법

### 1. Vanilla JS / TypeScript

```ts
import { KremeEditor } from 'kreme-md-editor';
import 'kreme-md-editor/styles.css';

const editor = new KremeEditor({
  element: document.querySelector('#editor')!,
  value: '# Hello World\n\n- [ ] 첫 번째 할 일',
  theme: 'light', // 'light' | 'dark' | 'auto'
  onChange: ({ markdown }) => {
    console.log(markdown);
  },
});

// Markdown 읽기 / 쓰기
const md = editor.getMarkdown();
editor.setMarkdown('## 업데이트된 내용');

// 정리
editor.destroy();
```

### 2. Web Component (Svelte, Angular, Solid, 일반 HTML 등)

Shadow DOM에 스타일이 캡슐화되어 있어 별도의 CSS import 없이도 동작합니다.

```ts
import 'kreme-md-editor/web-component';
```

```html
<kreme-md-editor
  id="doc"
  theme="auto"
  value="# 웹 컴포넌트로 바로 사용하기"
></kreme-md-editor>

<script>
  const el = document.getElementById('doc');
  el.addEventListener('change', (e) => {
    console.log(e.detail.markdown);
  });
</script>
```

### 3. React

```tsx
import { useRef, useState } from 'react';
import { KremeMdEditor, type KremeMdEditorRef } from 'kreme-md-editor/react';
import 'kreme-md-editor/styles.css';

export function DocumentPage() {
  const [markdown, setMarkdown] = useState('# React 연동 예시');
  const editorRef = useRef<KremeMdEditorRef>(null);

  return (
    <KremeMdEditor
      ref={editorRef}
      value={markdown}
      onChange={(next) => setMarkdown(next)}
      theme="light"
    />
  );
}
```

### 4. Vue 3

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { KremeMdEditor } from 'kreme-md-editor/vue';
import 'kreme-md-editor/styles.css';

const content = ref('# Vue 3 v-model 연동 예시');
</script>

<template>
  <KremeMdEditor v-model="content" theme="light" />
</template>
```

### 5. Svelte 4 / Svelte 5

#### 방법 A: Svelte Action (`use:kremeEditor`) — Svelte 4 & Svelte 5(Runes 포함) 모두 권장

```svelte
<script lang="ts">
  import { kremeEditor } from 'kreme-md-editor/svelte';
  import 'kreme-md-editor/styles.css';

  let markdown = $state('# Svelte 연동 예시'); // Svelte 4에서는 `let markdown = '# Svelte 연동 예시';`
</script>

<div
  use:kremeEditor={{
    value: markdown,
    theme: 'light',
    onChange: (next) => (markdown = next),
  }}
></div>
```

#### 방법 B: Svelte 컴포넌트 (`bind:value`)

```svelte
<script lang="ts">
  import KremeMdEditor from 'kreme-md-editor/svelte/KremeMdEditor.svelte';
  import 'kreme-md-editor/styles.css';

  let markdown = '# Svelte 컴포넌트 연동';
</script>

<KremeMdEditor bind:value={markdown} theme="light" />
```

---

## 이미지 등록 & AJAX 업로드 커스터마이징

이미지 파일은 **슬래시 커맨드(`/image` 또는 `/이미지`)**, **드래그 앤 드롭**, **클립보드 붙여넣기(`⌘V`)**, 또는 `editor.openImagePicker()` / `editor.uploadImage(file)` 메서드로 등록할 수 있습니다.

- **기본 동작 (옵션 미지정)**: `FileReader.readAsDataURL`을 사용해 base64 Data URL을 문서에 바로 삽입합니다.
- **AJAX 업로드 커스터마이징**: `onImageUpload` 콜백을 전달하면 서버 업로드 후 반환한 URL(문자열 또는 `{ src, alt?, title? }`)이 삽입됩니다. (`null` 반환 시 자동 삽입 취소)

### Vanilla JS / React / Vue / Svelte 공통 (`onImageUpload`)

```ts
const editor = new KremeEditor({
  element: document.querySelector('#editor')!,
  onImageUpload: async (file) => {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/uploads/images', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('이미지 업로드 실패');

    const { url } = await res.json();
    return { src: url, alt: file.name };
  },
  onImageUploadError: (error, file) => {
    console.error(`${file.name} 업로드 실패:`, error);
  },
});
```

### Web Component (`<kreme-md-editor>`)에서 이벤트로 처리하기

프로퍼티(`el.onImageUpload = async (file) => url`) 또는 취소 가능한 `image-upload` 커스텀 이벤트를 사용할 수 있습니다.

```js
const el = document.querySelector('kreme-md-editor');

el.addEventListener('image-upload', async (event) => {
  event.preventDefault(); // 기본 base64 삽입 비활성화
  const { file, insert } = event.detail;

  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('/api/uploads/images', { method: 'POST', body: formData });
  const { url } = await res.json();

  insert({ src: url, alt: file.name });
});
```

---

## 커스텀 스타일링 (CSS Variables)

`.kreme-editor` 또는 `<kreme-md-editor>`에 CSS 변수를 덮어써 브랜드 컬러와 타이포그래피를 손쉽게 맞출 수 있습니다.

```css
.kreme-editor,
kreme-md-editor {
  --kreme-bg: #ffffff;
  --kreme-text: #37352f;
  --kreme-accent: #2383e2;
  --kreme-radius: 10px;
  --kreme-padding-x: 28px;
  --kreme-padding-y: 24px;
}
```

---

## 로컬 개발 & 테스트

```bash
# 데모 플레이그라운드 실행 (http://localhost:5173)
npm run dev

# 단위/통합 테스트
npm test

# 타입 체크
npm run typecheck

# 라이브러리 빌드 (ESM, CJS, .d.ts, styles.css)
npm run build
```

## License

MIT
