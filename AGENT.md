# AGENT.md — `kreme-md-editor` 개발 가이드

이 문서는 `kreme-md-editor` 저장소에서 작업하는 AI 에이전트와 기여자를 위한 아키텍처, 규칙 및 검증 지침을 정리합니다.

## 프로젝트 목표

- **Notion 스타일 UX**: 슬래시 커맨드(`/`), 플로팅 툴바(Bubble Menu), 마크다운 단축키, 한글 IME 안정성, 깔끔한 타이포그래피와 라이트/다크 테마를 제공합니다.
- **프레임워크 비종속 연동성**: Tiptap / ProseMirror v3 기반의 Vanilla TypeScript 코어를 단일 소스로 두고, Web Component(`<kreme-md-editor>`)와 React/Vue/Svelte 어댑터를 단일 패키지의 Subpath Exports로 제공합니다.

---

## 디렉터리 구조

```text
src/
├── index.ts                      # 메인 엔트리 (Vanilla JS/TS 코어, 타입, 마크다운 유틸)
├── types.ts                      # 공개 TypeScript 타입 및 옵션 정의
├── core/
│   └── editor.ts                 # 프레임워크 독립 `KremeEditor` 클래스
├── extensions/
│   ├── slash-command.ts          # '/' 슬래시 커맨드 (Tiptap Suggestion + Floating UI)
│   ├── bubble-menu.ts            # 텍스트 선택 시 플로팅 툴바 (`BubbleMenuController`)
│   └── image-upload.ts           # 이미지 업로드(기본 Base64 + `onImageUpload` 콜백), 드롭/붙여넣기, 팝오버
├── markdown/
│   ├── parser.ts                 # GFM Markdown -> Tiptap HTML (`marked` + TaskList / `==highlight==`)
│   ├── serializer.ts             # ProseMirror/Tiptap JSON -> GFM Markdown 직렬화
│   └── index.ts
├── styles/
│   └── editor.css                # Notion 스타일 CSS (`--kreme-*` CSS Custom Properties)
├── web-component.ts              # `<kreme-md-editor>` Shadow DOM 커스텀 엘리먼트
├── react.ts                      # React 18/19 `<KremeMdEditor />` 및 `useKremeEditor`
├── vue.ts                        # Vue 3 `KremeMdEditor` (`v-model` 지원)
├── svelte.ts                     # Svelte 4/5 Action (`use:kremeEditor`) 및 Store (`createKremeStore`)
└── svelte/
    ├── KremeMdEditor.svelte      # Svelte `bind:value` 컴포넌트
    └── KremeMdEditor.svelte.d.ts # Svelte 컴포넌트 타입 선언

demo/                             # Vite 개발 서버용 인터랙티브 플레이그라운드
tests/                            # Vitest + jsdom 단위/통합 테스트
```

---

## 핵심 아키텍처 불변 규칙 (Invariants)

1. **프레임워크 코어 격리**
   - `src/core/`, `src/extensions/`, `src/markdown/`에는 `react`, `vue` 등 특정 프레임워크 의존성을 절대 추가하지 마세요.
   - 모든 편집 기능과 확장 UI는 Vanilla DOM + Tiptap 코어만으로 동작해야 합니다.

2. **Shadow DOM 호환 팝오버 배치**
   - `slash-command.ts`, `bubble-menu.ts`, `image-upload.ts`의 플로팅 UI(팝오버/토스트)는 `document.body`가 아니라 에디터 루트 요소(`.kreme-editor`) 내부에 마운트해야 합니다.
   - `<kreme-md-editor>`가 Shadow DOM을 사용하므로, 루트 내부 마운트를 유지해야 라이트 DOM과 Shadow DOM 모두에서 동일한 스타일과 위치 계산(`@floating-ui/dom`)이 보장됩니다.

3. **Tiptap v3 `StarterKit` 구성 주의**
   - `@tiptap/starter-kit` v3에는 `Link`, `Underline`, `ListKeymap`, `TrailingNode`, `UndoRedo`가 이미 포함되어 있습니다.
   - 해당 확장을 별도로 중복 등록하지 말고 `StarterKit.configure(...)` 옵션을 통해 설정하세요.

4. **CSS 번들링 및 `.d.ts` 청결성**
   - `src/index.ts`에 `.css` 파일을 직접 `import`하지 마세요 (`dist/index.d.ts`에 깨진 CSS 경로가 남는 것을 방지).
   - `dist/styles.css`, `dist/svelte/KremeMdEditor.svelte`, `dist/svelte/KremeMdEditor.svelte.d.ts`는 `vite.config.ts`의 `emitStaticAssets()` 플러그인이 생성하며, `<kreme-md-editor>`는 `editor.css?inline`으로 Shadow DOM 내부에 직접 주입합니다.

5. **Markdown 양방향 일관성**
   - 새 블록이나 인라인 마크(예: Table, Callout, Image 등)를 추가할 때는 반드시 아래 세 곳을 함께 업데이트하고 라운드트립 테스트를 추가하세요:
     1. `src/core/editor.ts` (Tiptap 확장 등록)
     2. `src/markdown/parser.ts` (Markdown → HTML 파싱)
     3. `src/markdown/serializer.ts` (Tiptap JSON → Markdown 직렬화)

6. **프레임워크 어댑터 동기화 규칙**
   - React(`src/react.ts`), Vue(`src/vue.ts`), Svelte(`src/svelte.ts`) 어댑터는 `value`/`modelValue`, `theme`, `readOnly` prop/param 변경 시 에디터 인스턴스를 재생성하지 않고 `setMarkdown` / `setTheme` / `setEditable`로 동기화합니다.
   - `react`, `vue`, `svelte`는 `peerDependencies`(optional) 및 `vite.config.ts`의 `rollupOptions.external`로 유지합니다.

---

## 자주 쓰는 명령어

```bash
# 개발 플레이그라운드 실행 (http://localhost:5173)
npm run dev

# TypeScript 타입 체크
npm run typecheck

# Vitest 단위/통합 테스트 실행
npm test

# 프로덕션 라이브러리 빌드 (ESM + CJS + .d.ts + styles.css)
npm run build
```

---

## 변경 작업 체크리스트

코드 수정 후 커밋 전 아래 항목을 모두 확인하세요.

- [ ] `npm run typecheck` 오류 0건
- [ ] `npm test` 전체 테스트 통과 (신규 기능은 `tests/`에 테스트 추가)
- [ ] `npm run build` 성공 및 `dist/index.d.ts`, `dist/styles.css` 정상 생성 확인
- [ ] `package.json`의 `exports` 변경 시 `tsconfig.json`의 `paths`와 `vite.config.ts`의 `alias`/`entry`도 함께 동기화
