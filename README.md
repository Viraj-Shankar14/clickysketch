# ClickySketch

ClickySketch is a clean-room, HeyClicky-inspired screen-aware AI tutor with ClickySketch branding. Hold a global hotkey, ask about what is on screen, and receive a streamed answer with optional speech, captions, screen annotations, and interactive visual lessons. It is built with Tauri v2, React 18, strict TypeScript, and a Rust native core.

**Current status:** the voice/text pipeline, opt-in screen capture, multi-monitor overlay, visual-directive parser, pointer/circle/arrow/label guidance, synchronized captions, and interactive projected 3D lesson stage are implemented. Model directives can mount the interactive 3D lesson directly inside the transparent screen overlay above the app being explained. Native Cargo validation still needs to run on Windows or macOS because this sandbox does not include Rust.

## Screenshots

![ClickySketch main UI](docs/screenshots/main-ui.webp)

![Interactive jet-engine lesson](docs/screenshots/jet-engine-lesson.webp)

![Screen-guide status card](docs/screenshots/screen-guide-status.webp)

![Interactive atom model floating over a Windows-style YouTube screen](docs/screenshots/atom-overlay-desktop.webp)

## Run it

Prerequisites: Node.js 20+, Rust stable, and native build tools. On Windows install Visual Studio 2022 Build Tools with **Desktop development with C++**. On macOS run `xcode-select --install`.

```bash
npm ci
npm run typecheck
npm run build
npm run tauri dev
```

The browser preview is useful for UI work:

```bash
npm run dev -- --host 127.0.0.1
```

For deterministic visual QA, use `/?demo=jet` for the interactive lesson or `/?demo=guide` for the visual-guide status card. These demo flags do not call an AI provider.

## First use

1. Create an OpenRouter key at [OpenRouter Keys](https://openrouter.ai/keys).
2. Open **Settings → AI**, paste the key, select a model available to your account, and run **Test connection**.
3. Allow microphone access if you want voice questions. Typing works without microphone access.
4. Enable **Look at my screen** only when you want one screenshot of the display under the pointer attached to that request.
5. Hold **Ctrl + Alt** on Windows, or **Ctrl + Option** on macOS, ask, and release.

Free-model quotas and provider availability change. Check OpenRouter’s current limits instead of hard-coding a quota into a UI. For a no-key privacy-first development setup, Ollama is documented in [`CLICKYSKETCH_SETUP.md`](CLICKYSKETCH_SETUP.md), but a provider selector and local model discovery are not yet wired into the product.

## Spatial-context behavior

The tutor prompt allows a deliberately small directive language:

```text
[[CLICKY_STEP kind=pointer|circle|arrow|label x=0.52 y=0.38 label="..." say="..." color=#65d6ff]]
[[CLICKY_MODEL kind=atom|solar-system|jet-engine|circuit]]
```

The pipeline parses directives while the response streams, strips them from visible and spoken text, validates coordinates and colors, limits plans to eight steps, and broadcasts the plan to the selected overlay. The overlay is click-through except for its caption controls. It advances automatically, supports next-step and close actions, and shows the same short narration as captions. A model directive opens a rotatable, zoomable, clickable teaching model below the transcript.

Supported deterministic lessons currently include atoms, orbital mechanics, jet engines, and simple circuits. The AI still answers ordinary questions normally. Add new spatial lessons in `src/visual/lesson.ts`; do not execute arbitrary model-generated code.

## Privacy and permissions

The API key is stored in webview local storage and sent only to the configured API endpoint. Screen capture is opt-in and occurs only when a question is submitted with the screen toggle enabled. The screenshot is sent to the model request and is not stored by ClickySketch. Hosted providers may retain what they receive under their own policies, so disable screen context for private work. Speech synthesis is opt-in and uses the operating system voice by default, so no TTS secret is shipped in the frontend.

Windows may require microphone permission and elevated ClickySketch when explaining an elevated application. macOS may require Microphone, Screen Recording, and Input Monitoring permissions.

## Useful locations

```text
src/assistant/pipeline.ts             capture -> prompt -> stream -> speech/visual plan
src/assistant/prompts.ts              tutor behavior and directive contract
src/visual/plan.ts                    safe visual-directive parser
src/visual/lesson.ts                  deterministic interactive lessons
src/components/visual/VisualStage.tsx projected 3D teaching stage
src/components/visual/VisualGuideOverlay.tsx screen-space guidance
src/windows/OverlayApp.tsx            native multi-monitor HUD and overlay events
src-tauri/src/                         hotkey, capture, overlay, and window integration
docs/HEYCLICKY_BEHAVIOR_RESEARCH.md   clean-room behavior research and sources
CLICKYSKETCH_SETUP.md                  full setup, provider, privacy, and testing guide
```

## Verification

```bash
npm run typecheck
npm run build
git diff --check
cd src-tauri && cargo fmt --all -- --check && cargo test
```

The first three commands are verified in the delivery sandbox. Cargo commands must be run on a Windows or macOS development machine with Rust installed.
