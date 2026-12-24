# Bright Spark

UK electrician simulator that runs in the browser. Read `docs/GAME.md` (vision, scope) and `src/shared/types.ts` (the contract) before any work.

## Commands

- `npm run dev`: http://localhost:5273 (fixed port; if it's already running, use it, don't start a second)
- `npm test`, `npm run typecheck`, `npm run build` (one self-contained `dist/index.html`)
- `bash scripts/publish.sh "what changed"`: puts committed `main` live at https://matthewbroatch.github.io/bright-spark/ (Head of Engineering only, after playing it)

## Who owns what

| Area | Specialist (`.claude/agents/`) |
|---|---|
| `src/shared/`, `docs/GAME.md`, scope | Head of Engineering |
| `src/engine/` | circuit-engineer |
| `src/content/`, `docs/ACCURACY.md` | sparky-teacher |
| `src/ui/`, `src/main.tsx`, `index.html` | game-artist |
| `src/qa/`, `docs/QA.md` | snagger |

Several sessions share this folder at once. Edit only your own area; need something elsewhere, put it in your report. Don't commit, switch branch or stash: the Head of Engineering commits.

## Hard rules

- `engine/` and `content/` never import from `ui/`, React or the DOM. `ui/` uses the engine only through `EngineApi` from `src/engine/index.ts`, and content only through `src/content/index.ts`.
- Correct wiring is judged by electrical behaviour, never by matching our reference answer.
- Electrical facts must be right for UK homes (BS 7671:2018+A4:2026). Unsure? Check a proper source (IET, Electrical Safety First, HSE, gov.uk) or leave it out. Don't copy text from sources; write our own.
- Ships in a sandboxed page: everything inlined, only Google Fonts may load from outside. No `alert/confirm/prompt`, downloads or `window.open`. `localStorage` may be missing or throw: wrap it and carry on. Audio starts only from a user gesture.
- Works with mouse, touch and keyboard, from a 360px phone to a big desktop. Honour `prefers-reduced-motion`.
- User-facing copy: British English, short, no em dashes.
