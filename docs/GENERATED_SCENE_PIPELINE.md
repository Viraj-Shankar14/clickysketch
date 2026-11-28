# ClickySketch generated-scene pipeline

## Goal

Turn a user request such as “explain this jet engine,” “show me how a Raspberry Pi camera connects,” or “visualize how a transformer works” into a high-quality, interactive scene that appears directly over the selected display. The scene must use the current screenshot as context, remain synchronized with spoken teaching, allow the user to rotate and select parts, and never execute model-generated code.

This is a clean-room architecture for ClickySketch. The current deterministic SVG lessons remain a fallback, not the target representation.

## What the public behavior implies

The reference interaction has two separate layers. A transparent full-screen overlay covers each display and draws an assistant pointer above the user’s app while the user’s real mouse continues to work underneath. The model is a screen-native visual scene, not a chat card. Public demos describe generating custom overlays, diagrams, and interactive 3D scenes from the current screen context, including a custom jet-engine cutaway and hardware walkthroughs. The scene is generated on demand rather than selected from a small fixed catalog.

The practical consequence is that ClickySketch needs a scene compiler and renderer. It should not expand `LessonKind` forever or ask a language model to emit React, SVG, shader code, or arbitrary JavaScript.

## Proposed system

```text
question + screenshot + display metadata + conversation context
                       |
                       v
              Scene planner / router
                       |
          typed Scene IR + teaching timeline
                       |
          validator + budget / safety gate
                       |
        +--------------+----------------+
        |                               |
 procedural compiler              asset resolver
 primitives / curves /             licensed GLB / local cache /
 labels / arrows / flows           optional generated asset
        |                               |
        +---------------+---------------+
                        v
              Three.js scene runtime
     PBR materials + lighting + animation + picking
                        |
                        v
             transparent native overlay
       screen anchor + captions + assistant pointer
```

The planner produces data. The renderer owns all executable behavior. A model response can request a scene, but it cannot send code to `eval`, create a shader string, open a URL, or call a native command.

## Scene IR v1

Add `src/visual/scene.ts` as a versioned, JSON-serializable intermediate representation. Keep it independent from Three.js so the same plan can be tested, cached, logged, and rendered by a fallback implementation.

```ts
export interface SceneDocument {
  version: 1;
  id: string;
  title: string;
  summary: string;
  coordinateSystem: "right-handed-y-up";
  units: "meters" | "relative";
  camera: SceneCamera;
  environment: SceneEnvironment;
  nodes: SceneNode[];
  materials: SceneMaterial[];
  animations: SceneAnimation[];
  callouts: SceneCallout[];
  timeline: TeachingBeat[];
  source: {
    mode: "procedural" | "asset" | "hybrid";
    assetIds?: string[];
    confidence: number;
  };
}

export interface SceneNode {
  id: string;
  name: string;
  parentId?: string;
  primitive?: "box" | "sphere" | "cylinder" | "cone" | "torus" | "capsule" | "tube" | "extrusion" | "mesh";
  assetRef?: string;
  transform: { position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number] };
  materialId: string;
  visible: boolean;
  selectable: boolean;
  semanticRole?: "part" | "flow" | "label-anchor" | "cutaway" | "decorative";
  geometry?: Record<string, number>;
}

export interface SceneMaterial {
  id: string;
  kind: "pbr" | "glass" | "metal" | "emissive" | "toon" | "wireframe";
  baseColor: string;
  metalness: number;
  roughness: number;
  opacity: number;
  emissive?: string;
  transmission?: number;
  textureRef?: string;
}

export interface SceneAnimation {
  id: string;
  targetNodeIds: string[];
  kind: "rotate" | "translate" | "scale" | "flow" | "pulse" | "explode" | "cutaway";
  durationMs: number;
  loop: boolean;
  keyframes?: number[][];
}

export interface TeachingBeat {
  id: string;
  say: string;
  focusNodeIds: string[];
  animationIds: string[];
  screenAnchor?: { x: number; y: number };
  waitFor?: "timer" | "user-select" | "user-next";
}
```

The initial schema deliberately uses a controlled primitive vocabulary. Complex geometry arrives through `assetRef`, while generated procedural scenes use boxes, cylinders, tubes, cutaways, flow paths, instancing, and labels. This produces useful scenes quickly and gives the renderer predictable bounds.

## Generation modes

### 1. Procedural mode: fast and local

The planner converts the explanation into primitives and relationships. This is the default for diagrams, circuits, molecules, software flows, motherboard connections, engine airflow, and other structured concepts.

Examples:

- A circuit becomes components plus wires, current-flow particles, and a timeline.
- A jet engine becomes concentric shafts, fan blades, compressor stages, a combustor volume, turbine blades, a nozzle, and an airflow ribbon.
- A motherboard connection becomes a board plane, sockets, connector geometry, highlighted pins, and a cable insertion animation.

Procedural mode should normally appear within one response turn and work without a remote asset-generation service.

### 2. Asset mode: high-fidelity reusable objects

The asset resolver finds a local or licensed `.glb` asset, validates it, and maps semantic parts to teaching callouts. glTF is the correct interchange format because it carries node hierarchies, meshes, PBR metallic-roughness materials, textures, cameras, and animations. Three.js `GLTFLoader` supports glTF 2.0 and compression/material extensions such as Draco, Meshopt, KTX2, clearcoat, transmission, and volume. [1] [2]

Asset metadata must include:

- Source URL and license.
- Hash and cache key.
- Part-name mapping.
- Bounding-box and scale metadata.
- Allowed display and redistribution terms.
- A low, medium, and high-quality representation when available.

Do not silently download arbitrary models from search results. Use a curated catalog, user-provided files, or a provider with explicit licensing metadata.

### 3. Hybrid mode: best product quality

Use a high-fidelity asset for the main object, then add procedural overlays for the explanation. For example, a licensed engine GLB provides the shell, blades, and materials; ClickySketch adds an animated airflow volume, numbered callouts, cutaway opacity, and spoken teaching beats. This is the most realistic path to the visual quality requested without expecting a text model to invent every triangle correctly.

### 4. Generated-asset mode: slow and optional

For an object that is not in the catalog, a provider adapter may request a GLB or a multi-view asset from a remote or local text-to-3D service. This runs asynchronously and shows a procedural explanation immediately while the high-fidelity asset loads later. Generated assets must pass a size, polygon, material, texture, license, and malware-free validation step before entering the renderer.

The UI should label this path as “building a detailed model” and allow the user to continue with the procedural explanation. It must never block the voice answer waiting indefinitely for a perfect asset.

## Renderer choice

Use Three.js as the scene runtime, isolated behind `src/visual/runtime/`. A plain Three.js layer is preferable to pushing more scene state through React. React owns lifecycle and controls; Three.js owns the render loop, object graph, materials, picking, animation mixers, and resource disposal.

Use WebGL as the required fallback and make WebGPU an optional enhancement. Three.js documents `WebGPURenderer` as a newer renderer with a WebGL 2 fallback path, but desktop WebView support and driver behavior still need validation across Windows WebView2 and macOS WebKit. [3]

Recommended runtime modules:

```text
src/visual/scene.ts                 Scene IR and JSON schema
src/visual/sceneValidator.ts        bounds, enums, budgets, safe defaults
src/visual/sceneCompiler.ts         Scene IR -> Three.js object graph
src/visual/assetResolver.ts         local/cache/catalog/provider assets
src/visual/runtime/SceneRuntime.ts  camera, lights, renderer, picking, disposal
src/visual/runtime/SceneCanvas.tsx   React host and overlay lifecycle
src/visual/runtime/labels.ts        2D labels and leader lines
src/visual/runtime/animation.ts      beats, flow particles, cutaways
src/visual/runtime/performance.ts   DPR, LOD, instancing, frame budget
```

Use physically based materials and a controlled environment light. A dark translucent scene panel should not be the model’s visual identity. The model should be rendered as a cutout or floating scene with soft contact shadows, clear silhouette, semantic callouts, and restrained post-processing. The panel/caption is UI chrome; the scene is the teaching object.

## Screen-native placement

The native overlay remains one transparent window per display. A generated scene receives a `DisplayContext`:

```ts
interface DisplayContext {
  monitor: number;
  screenshotWidth: number;
  screenshotHeight: number;
  displayWidth: number;
  displayHeight: number;
  scaleFactor: number;
  cursor: { x: number; y: number };
}
```

The planner can provide a normalized anchor or a semantic region from the screenshot. The overlay converts screenshot coordinates to display coordinates, clamps the model to a safe margin, and keeps the model above the target without covering it completely. The app’s native overlay owns the window position; the Three.js runtime only receives local CSS-pixel bounds.

The model should have three placement modes:

- **Anchor:** attached near a detected UI region or object.
- **Free scene:** centered in an empty region of the current display.
- **Trace:** follows a sequence of screenshot regions while the teaching timeline advances.

The assistant pointer remains a rendered triangle or arrow. It should not move the user’s real mouse unless a separate, explicitly confirmed computer-control feature is added later.

## Teaching and interaction model

Every scene is paired with a teaching timeline. Each beat contains speech, focus nodes, an animation, optional screen-space pointing, and a completion condition.

For a jet engine:

1. Fade in the cutaway shell and point to the intake.
2. Animate airflow particles through the fan and compressor.
3. Pulse the combustor and show fuel/air mixing.
4. Rotate the turbine and show shaft coupling.
5. Expand the nozzle flow and connect it to thrust.
6. Pause and let the user click a part for a follow-up question.

For a motherboard or connector:

1. Match the detected board region from the screenshot.
2. Spawn the connector model near the socket.
3. Highlight orientation markers.
4. Animate insertion along a constrained path.
5. Pause for user confirmation before claiming the physical action is complete.

Selecting a part sends only `{sceneId, nodeId, nodeName, currentBeat}` back to the assistant. It does not send executable scene data or a raw click command.

## Quality ladder and budgets

A generated scene should have explicit budgets:

- Initial procedural scene: under 250 ms compile time where possible.
- First useful frame: under 1 second.
- Default overlay canvas: 30–60 FPS depending on hardware.
- Default scene: under 150 draw calls and under 150k triangles.
- Hard scene cap: configurable, with an automatic downgrade before frame rate collapses.
- Texture budget: KTX2/Basis where supported, bounded total pixels, and disposal on close.
- Asset budget: compressed GLB, validated file size, and cache eviction.

Use on-demand rendering when the scene is static and invalidate only for pointer movement, camera changes, selection, and animation. Reuse materials and geometries, instance repeated parts, load low-resolution assets before high-resolution ones, and use LOD for distant or small objects. These techniques are directly recommended in React Three Fiber’s performance guidance. [4]

Use GPU capability detection to select a quality preset:

```text
low:    WebGL, no post effects, low DPR, procedural fallback
medium: WebGL, PBR, shadows, limited particles, medium GLB
high:   WebGPU/WebGL, transmission, higher DPR, soft shadows, high GLB
```

## Safety and trust boundaries

The scene planner is untrusted input. Validate it with a JSON Schema and semantic checks:

- Allow-list all enums and primitive types.
- Clamp transforms, opacity, roughness, metalness, particle count, and animation duration.
- Reject NaN, Infinity, huge arrays, data URLs, script-like strings, and external URLs in scene fields.
- Limit node count, triangle estimates, texture dimensions, and total asset bytes.
- Do not accept shader code, JavaScript, HTML, SVG with scripts, or arbitrary WASM from a model.
- Download assets only through an allow-listed resolver and inspect MIME type, extension, hash, and license metadata.
- Keep native commands out of the scene renderer.
- Require explicit confirmation for any future computer-control action.

## Provider strategy

Keep the model provider and asset provider separate.

- **Planner model:** produces a concise scene IR and teaching timeline from the screenshot and question.
- **Asset resolver:** maps semantic requests to local, curated, user-provided, or optional generated GLB assets.
- **Renderer:** never calls a model and never interprets natural language.

The first implementation can use the existing OpenRouter streaming path for the planner. Add a provider adapter later for local Ollama or another compatible endpoint. The asset-generation adapter should be optional and server-side or local; permanent vendor secrets must not ship in the frontend.

## Migration plan

### Phase 1: renderer foundation

Add Three.js, create a transparent `SceneCanvas`, implement PBR lighting, camera controls, raycast selection, labels, animation timeline, disposal, and a procedural scene compiler. Replace the current projected SVG stage only for the overlay path; keep the SVG fallback for environments where WebGL initialization fails.

### Phase 2: typed scene planner

Add `SceneDocument`, schema validation, bounded directive extraction, streaming-safe finalization, and a planner prompt that returns JSON only inside a bounded response envelope. Add procedural templates for engine flow, circuit, atom, motherboard, connector, and software timeline scenes.

### Phase 3: asset catalog and hybrid scenes

Add a local/cache catalog with explicit license metadata, GLB validation, Draco/Meshopt/KTX2 decoding, semantic part mapping, low/medium/high variants, and hybrid overlays. Start with a small number of high-quality, properly licensed assets rather than scraping arbitrary models.

### Phase 4: screen anchoring and walkthroughs

Pass display metadata and screenshot regions into the planner. Add anchor modes, region tracking, teaching beats, click-to-ask on scene parts, pause/next controls, and user-confirmed completion states.

### Phase 5: optional generated assets

Add an asynchronous generated-asset adapter. Show a procedural scene immediately, upgrade to a generated or catalog GLB when ready, preserve node IDs across the upgrade, and cache only validated assets. Measure generation latency and failure rates before making it the default.

## Acceptance tests

A first production-quality milestone should pass these tests:

1. “Explain this jet engine” produces a transparent overlay with a cutaway, airflow animation, five labeled parts, and synchronized narration.
2. “How do I connect this camera cable to the board?” uses the screenshot region, shows the connector orientation, and pauses before any claim that the physical connection is complete.
3. “Explain this circuit” highlights current flow and lets the user click the resistor for a follow-up.
4. A malformed or hostile model response produces a safe fallback scene and never executes code.
5. Closing the overlay disposes geometries, materials, textures, animation mixers, and event listeners.
6. The app stays interactive on low-end WebGL hardware by downgrading quality and falling back to the current SVG lesson.
7. The same scene can be replayed from its JSON document without the original model call.
8. The README and screenshots describe only capabilities that are actually implemented.

## References

[1]: https://threejs.org/docs/pages/GLTFLoader.html "Three.js GLTFLoader documentation"
[2]: https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html "Khronos glTF 2.0 specification"
[3]: https://threejs.org/docs/pages/WebGPURenderer.html "Three.js WebGPURenderer documentation"
[4]: https://r3f.docs.pmnd.rs/advanced/scaling-performance "React Three Fiber scaling performance guidance"
[5]: https://www.youtube.com/watch?v=YlW_-hdw7hs "Public real-time graphics demonstration"
[6]: https://isaacflath.com/building/how-clicky-works "Independent transparent overlay architecture analysis"
[7]: https://www.linkedin.com/posts/farza-majeed-76685612a_today-were-shipping-real-time-graphics-activity-7521605706270162945-naOS "Public real-time graphics announcement"
