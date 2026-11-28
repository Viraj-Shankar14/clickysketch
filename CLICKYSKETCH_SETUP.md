# ClickySketch delivery and setup guide

This checkout contains the ClickySketch Tauri v2 desktop application plus an interactive visual lesson stage and a screen-space guidance overlay. The existing application remains the source of truth for screen-aware answers, microphone push-to-talk, streaming responses, system speech, the Dynamic Island overlay, and privacy controls.

## What was completed

The 3D milestone is now functional without a separate 3D service or paid asset API. When a question clearly benefits from a spatial model, ClickySketch opens a visual lesson for atoms, orbital mechanics, jet engines, or simple circuits. The stage supports drag-to-rotate, scroll or +/- zoom, selectable labeled components, and a short key-idea explanation. Ordinary questions do not open a visual automatically.

The visual stage uses deterministic SVG projection rather than a large rendering dependency. That keeps the preview and Tauri builds small, avoids a WebGL compatibility requirement, and still gives the user a real rotatable 3D teaching view. It is intentionally a teaching model, not an engineering-accurate CAD simulation.

### Screen guidance and synchronized teaching

The tutor may emit the constrained directives below when a screenshot-based explanation genuinely benefits from a visual cue:

```text
[[CLICKY_STEP kind=pointer|circle|arrow|label x=0.52 y=0.38 label="..." say="..." color=#65d6ff]]
[[CLICKY_MODEL kind=atom|solar-system|jet-engine|circuit]]
```

`pipeline.ts` keeps the raw streamed response, parses the safe subset, strips directives from chat and speech, and broadcasts the validated plan to `OverlayApp`. Coordinates are normalized from 0 to 1 against the captured display. Plans are capped at eight steps, malformed attributes are ignored, and only known lesson kinds can open a model. A model directive now mounts the interactive SVG 3D stage inside the transparent native overlay, so the atom, jet, circuit, or orbital model can float above the application being explained. The native overlay remains click-through except for the model card and caption controls. The current step is captioned while speaking, advances automatically, and can be advanced or dismissed manually.

The assistant pointer is a distinct rendered cursor/annotation at the screen coordinate. It is not yet an OS-level mouse driver and does not move or click the real Windows pointer. Any future computer-control mode must remain separate and require explicit confirmation before typing, clicking, or moving the user’s cursor.

For screenshot-ready UI checks, run `npm run dev -- --host 127.0.0.1` and open `/?demo=jet`, `/?demo=guide`, or `/?view=overlay&demo=atom-overlay`. The last route renders a Windows/YouTube-style desktop demonstration with an atom model floating above it. The repository includes captured examples in `docs/screenshots/`.

The existing screen checkbox remains authoritative: when **Look at my screen** is off, `pipeline.ts` never calls native capture and the model request contains no image. The spoken-answer checkbox only gates `Speaker.speak`; text streaming and chat history continue when speech is off. API keys stay in webview local storage and are sent only to the configured API endpoint.

## Requirements

- Node.js 20 or newer.
- Rust stable and Cargo for a native Tauri build.
- Windows: Visual Studio 2022 Build Tools with **Desktop development with C++**.
- macOS: Xcode command-line tools (`xcode-select --install`).
- An OpenRouter API key for the currently wired provider.

The Linux sandbox used for this delivery has Node.js but does not have Rust/Cargo, so the frontend build was verified here while the native Cargo test/build must be run on a Windows or macOS development machine.

## Install and run the frontend preview

```bash
npm ci
npm run build
npm run dev -- --host 127.0.0.1
```

Open the Vite URL printed in the terminal. The browser preview provides the UI and a synthetic screen capture. Native hotkeys, real capture, tray behavior, and the Tauri overlay require the desktop run below.

## Run the desktop app

```bash
npm ci
cd src-tauri
cargo check
cd ..
npm run tauri dev
```

Use the tray menu to quit. Closing the main window hides it to the tray so the global hotkey can continue working.

## Configure the current AI provider

1. Create an OpenRouter account and API key at [OpenRouter Keys](https://openrouter.ai/keys).
2. Start ClickySketch and open **Settings → AI**.
3. Paste the key into the password field and click **Test connection**.
4. Leave the default model in place for the first test, or enter another OpenRouter chat model that supports image input when screen context is enabled.
5. For voice questions, also verify **Settings → Voice → Test** and grant microphone permission.

OpenRouter's current documentation says the key status and free-model counters can be checked with `GET https://openrouter.ai/api/v1/key`. Free-model limits vary by account policy and model; do not hard-code a quota into a production UI. A 429 can come from the OpenRouter platform or an upstream provider, so the app should show the returned error rather than assuming that a key is invalid. See [OpenRouter rate limits](https://openrouter.ai/docs/api_reference/limits).

The speech-to-text setting currently uses the configured OpenRouter transcription model. If the account or model requires credits, typed questions still work and spoken answers can remain enabled or disabled independently.

## Privacy and permissions

- **Look at my screen off:** no screenshot capture is attempted and no image is attached to the request.
- **Look at my screen on:** one screenshot of the display under the pointer is captured for that request. Native overlay windows are excluded from capture where the operating system supports it.
- **Speak answers aloud off:** the assistant still streams and stores text, but no speech synthesis is queued.
- The API key is local to this computer. Never put it in `.env`, source files, screenshots, or Git commits.
- Windows may require microphone permission in **Settings → Privacy & security → Microphone**. macOS may require Microphone, Screen Recording, and Input Monitoring permissions.

## Using the new visual lesson

Ask a question containing a supported spatial concept, for example:

- “How does a jet engine work?”
- “Explain voltage and current in a circuit.”
- “Why do planets stay in orbit?”
- “What are protons and electrons doing in an atom?”

The regular AI explanation still appears in the transcript. The visual stage is shown below the transcript and can be closed without affecting the answer. Drag inside the stage to rotate it, use the mouse wheel or +/- buttons to zoom, and click a labeled part for a small callout.

To add another lesson, extend `src/visual/lesson.ts` with a `VisualLesson` definition and add a narrowly scoped keyword rule to `inferVisualLesson`. Keep the model explanatory and deterministic; do not generate arbitrary executable code from model output.

## Global hotkey behavior

The native implementation listens for Ctrl + Alt on Windows and Ctrl + Option on macOS. It uses a low-level listener, its own modifier state, a short hold debounce, and periodic physical-state reconciliation. This is why it can work while the main window is focused and while the user is typing. A non-modifier key joining the chord cancels the hold so normal shortcuts are not hijacked. The on-screen hold-to-talk button remains available as a separate path.

If Windows is running an elevated application, Windows may prevent a non-elevated ClickySketch process from observing that application's input. Run ClickySketch at the appropriate elevation only when necessary; do not run unknown software as administrator.

## Alternative providers researched

The current code is deliberately wired to OpenRouter so it can be tested immediately with one key and its existing streaming/image request path. Two practical alternatives were checked for future provider adapters:

- **Local Ollama:** the official API exposes a local server at `http://localhost:11434/api`; local requests do not need an API key. Its vision API accepts base64 images in an `images` array. This is the strongest privacy-first development option, but the current ClickySketch Tauri frontend does not yet include an Ollama provider selector, model discovery, or local-model download flow. See [Ollama API introduction](https://docs.ollama.com/api/introduction) and [Ollama vision](https://docs.ollama.com/capabilities/vision).
- **Google Gemini Developer API:** official limits are project-level and expressed as RPM, TPM, and RPD. They vary by model and project tier, and active limits should be read in AI Studio rather than copied into app code. It is a reasonable future hosted multimodal adapter, but adding it safely needs a provider abstraction and an API-key storage decision first. See [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).

For natural voice, the shipped path intentionally uses the operating system's speech synthesis so it does not require another secret or a recurring voice bill. For fully local neural voice, Kokoro or Piper are practical future adapters, but they add model downloads, runtime packaging, and platform-specific testing; keep them behind the `Speaker` class. A hosted neural voice provider can be added later behind a backend or short-lived token exchange and should not be called directly from the frontend with a permanent secret.

## Verification performed

- `npm ci --no-audit --no-fund` completed successfully.
- `npm run typecheck` and `npm run build` completed successfully after the visual-plan, overlay, guide-card, and demo changes, including TypeScript checking and Vite production bundling.
- Browser preview screenshots were captured for the main ClickySketch UI, the interactive jet-engine lesson, and the guide status card; they are stored under `docs/screenshots/` and linked from the root README.
- The repository was inspected together with the reference `clicky-windows` project. Useful patterns confirmed there include low-level hotkey state reconciliation, privacy-aware screen capture, noise-gated audio, and a distinct assistant pointer.
- `cargo fmt` and `cargo test` were not runnable in this Linux sandbox because `cargo` is not installed. Run them on Windows or macOS before distributing a native build:

```bash
cargo fmt --all -- --check
cargo test --manifest-path src-tauri/Cargo.toml
```

## Important remaining work

Google OAuth, a hosted website/account backend, real asset retrieval, arbitrary model-generated diagrams, neural voice streaming, installers, and Windows/macOS hardware validation are not claimed as complete in this delivery. They require backend credentials, platform permissions, or a larger product/security scope. The existing architecture is a good base for those additions, but they should be implemented behind explicit provider and account boundaries rather than by putting secrets in the desktop frontend.
