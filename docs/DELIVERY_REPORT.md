# ClickySketch engineering delivery report

## Repository audit

The main repository is a Tauri v2 desktop application with a React 18 strict-TypeScript frontend and a Rust native core. The frontend already included streaming OpenRouter chat, OpenRouter transcription, browser/system speech synthesis, microphone recording, screen capture through Tauri commands, a native multi-monitor overlay, selective click-through hit regions, and a low-level push-to-talk state machine.

The reference `clicky-windows` repository was inspected for screen capture coordinate handling, privacy redaction, microphone noise gating, hotkey reconciliation, and the assistant pointer. Its strongest patterns are useful for later native improvements, but its Python/Qt architecture is not a drop-in replacement for this Tauri application. No reference code was copied into the product.

## Implemented in this delivery

- Added `src/visual/lesson.ts`, a deterministic visual-lesson registry with four supported teaching models: atom, solar system/orbits, jet engine, and simple circuit.
- Added `src/components/visual/VisualStage.tsx`, an interactive projected 3D stage with drag rotation, wheel and button zoom, selectable labeled components, connection lines, and a key-idea callout.
- Added matching pixel-style visual-stage CSS without introducing a large rendering dependency.
- Added intentional question routing in `src/assistant/pipeline.ts`; visual lessons appear only for spatial concepts with a known model, while all questions continue through the normal AI response flow.
- Added assistant-store state to open and dismiss a visual lesson from the chat page.
- Added `src/visual/plan.ts`, a bounded clean-room visual-directive protocol for pointer, circle, arrow, label, and known 3D-model requests.
- Added `VisualGuideOverlay` and native event wiring for click-through screen guidance, synchronized captions, automatic step progression, next-step control, and shared close behavior.
- Updated the streaming pipeline to parse plans incrementally, remove directives from transcript and speech, broadcast plans to the selected monitor, and fall back to the deterministic lesson registry for supported spatial questions.
- Added an in-chat guide status card and polished translucent motion styling without removing the pixel sky-and-hills identity.
- Added deterministic `?demo=jet` and `?demo=guide` preview states and captured screenshots in `docs/screenshots/`.
- Mounted known interactive 3D lessons inside the transparent overlay itself and added a `?view=overlay&demo=atom-overlay` Windows/YouTube-style demonstration screenshot. The rendered assistant pointer guides visually but does not move the OS cursor or click applications.
- Added clean-room HeyClicky behavior research with public source links in `docs/HEYCLICKY_BEHAVIOR_RESEARCH.md`.
- Updated README and added `CLICKYSKETCH_SETUP.md` with exact install/run steps, API-key setup, privacy behavior, provider research, and platform caveats.
- Removed stale hard-coded free-tier claims from the root README.

## Privacy and reliability checks

The existing screen toggle is respected before capture: both typed and voice flows create a screenshot promise only when `useScreen` is true. The screenshot is attached only when a capture succeeds. The speech toggle gates only speech synthesis, so text output is not lost. The native hotkey state machine uses a debounce, cancellation when another key joins the chord, and physical-state reconciliation for stuck-key recovery.

## Verification

`npm ci --no-audit --no-fund`, `npm run typecheck`, `npm run build`, and `git diff --check` passed after the changes. The build ran TypeScript checking and Vite production bundling. Browser preview screenshots were captured for the main UI, jet-engine lesson, and guide status state. Native Cargo formatting and tests were not runnable in the delivery sandbox because Cargo is not installed; they are explicitly documented for Windows/macOS verification.

## Remaining product work

The website, Google OAuth, account backend, neural voice streaming, arbitrary model-generated diagrams, 3D asset retrieval, installers, and real Windows/macOS hardware validation remain separate work. They need credentials, backend/session security, OS permissions, or a wider test matrix and are not represented as complete here.
