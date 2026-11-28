# ClickySketch

ClickySketch is a screen-aware AI tutor for Windows and macOS. Hold a global hotkey, ask about the application in front of you, and receive a streamed answer with optional voice, captions, screen-space pointers, annotations, walkthrough steps, and interactive visual explanations.

It is built with Tauri v2, React 18, strict TypeScript, and a Rust native core.

## Screenshots

![ClickySketch main UI](docs/screenshots/main-ui.webp)

![ClickySketch screen-guide status](docs/screenshots/screen-guide-status.webp)

## What works today

- Opt-in screenshot context for typed and voice questions.
- Global push-to-talk on Windows and macOS.
- Streaming text answers and operating-system speech synthesis.
- Transparent multi-monitor overlay with a rendered assistant pointer.
- Pointer, circle, arrow, label, caption, and step guidance.
- Interactive projected teaching views for atoms, orbital mechanics, jet engines, and circuits.
- Drag-to-rotate, zoom, selectable parts, labels, and key-idea explanations.
- Privacy controls that keep screen capture and speech disabled unless selected.

The current visual system is a deterministic teaching foundation. It does not yet claim arbitrary AI-generated 3D scenes for every object or a real operating-system mouse driver.

## Run it

Prerequisites: Node.js 20+, Rust stable, and native build tools. On Windows install Visual Studio 2022 Build Tools with **Desktop development with C++**. On macOS run `xcode-select --install`.

```bash
npm ci
npm run typecheck
npm run build
npm run tauri dev
```

For browser UI work:

```bash
npm run dev -- --host 127.0.0.1
```

The browser preview supports a deterministic guidance check with `/?demo=guide`.

## First use

1. Create an OpenRouter key at [OpenRouter Keys](https://openrouter.ai/keys).
2. Open **Settings → AI**, paste the key, select a model available to your account, and run **Test connection**.
3. Allow microphone access for voice questions. Typed questions work without microphone access.
4. Enable **Look at my screen** only when you want one screenshot attached to the request.
5. Hold **Ctrl + Alt** on Windows, or **Ctrl + Option** on macOS, ask, and release.

Free-model quotas and provider availability change. For a no-key local development option, see the Ollama notes in [`CLICKYSKETCH_SETUP.md`](CLICKYSKETCH_SETUP.md).

## Visual guidance

The tutor can emit a small, validated visual plan while answering:

```text
[[CLICKY_STEP kind=pointer|circle|arrow|label x=0.52 y=0.38 label="..." say="..." color=#65d6ff]]
[[CLICKY_MODEL kind=atom|solar-system|jet-engine|circuit]]
```

The pipeline removes these directives from visible and spoken text, validates them, limits plans to eight steps, and broadcasts them to the selected display overlay. The overlay is click-through except for its interactive model and controls. The pointer is a rendered guide, so the user’s real mouse remains available underneath it.

## Privacy and permissions

The API key is stored in webview local storage and sent only to the configured API endpoint. Screen capture occurs only when the screen toggle is enabled and a question is submitted. Hosted providers may retain what they receive under their own policies, so disable screen context for private work. Speech uses the operating-system voice by default and does not require a TTS secret in the frontend.

Windows may require microphone permission and elevated ClickySketch when explaining an elevated application. macOS may require Microphone, Screen Recording, and Input Monitoring permissions.

## Project map

```text
src/assistant/pipeline.ts             capture -> prompt -> stream -> speech/visual plan
src/assistant/prompts.ts              tutor behavior and directive contract
src/visual/plan.ts                    safe visual-directive parser
src/visual/lesson.ts                  deterministic interactive lessons
src/components/visual/VisualStage.tsx projected teaching stage
src/components/visual/VisualGuideOverlay.tsx screen-space guidance
src/windows/OverlayApp.tsx            native multi-monitor overlay events
src-tauri/src/                         hotkey, capture, overlay, and window integration
CLICKYSKETCH_SETUP.md                  setup, providers, privacy, and testing
docs/GENERATED_SCENE_PIPELINE.md      arbitrary geometry, materials, rendering, and scene-generation design
```

## Verification

```bash
npm run typecheck
npm run build
git diff --check
cd src-tauri && cargo fmt --all -- --check && cargo test
```

The frontend checks are verified in the delivery sandbox. Cargo commands must be run on a Windows or macOS development machine with Rust installed.
