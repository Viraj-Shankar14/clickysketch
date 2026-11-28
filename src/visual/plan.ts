import type { LessonKind } from "./lesson";

export type VisualStepKind = "pointer" | "circle" | "arrow" | "label";

export interface VisualStep {
  id: string;
  kind: VisualStepKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  label: string;
  say: string;
  color: string;
}

export interface VisualPlan {
  mode: "guide" | "model";
  title: string;
  modelKind?: LessonKind;
  steps: VisualStep[];
}

const DIRECTIVE = /\[\[CLICKY_(?:STEP|MODEL)[\s\S]*?\]\]/g;
const STEP = /\[\[CLICKY_STEP\s+([^\]]+)\]\]/g;
const MODEL = /\[\[CLICKY_MODEL\s+([^\]]+)\]\]/g;
const ATTR = /(\w+)=(?:"([^"]*)"|'([^']*)'|([^\s]+))/g;
const colors = ["#65d6ff", "#ffd166", "#ff8c69", "#8de38f", "#c69cff"];

function attrs(source: string): Record<string, string> {
  const result: Record<string, string> = {};
  let match: RegExpExecArray | null;
  while ((match = ATTR.exec(source)) !== null) {
    const key = match[1];
    if (key) result[key] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  ATTR.lastIndex = 0;
  return result;
}
function number(value: string | undefined, fallback = 0.5): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : fallback;
}
function modelKind(value: string | undefined): LessonKind | undefined {
  return value === "atom" || value === "solar-system" || value === "jet-engine" || value === "circuit" ? value : undefined;
}

/**
 * Parses an intentionally tiny, non-executable annotation language. Unknown attributes and
 * malformed directives are ignored, so model output can never execute code in the desktop app.
 */
export function parseVisualResponse(raw: string): { text: string; plan: VisualPlan | null } {
  const modelMatch = MODEL.exec(raw);
  const steps: VisualStep[] = [];
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = STEP.exec(raw)) !== null && index < 8) {
    const value = attrs(match[1] ?? "");
    const kind: VisualStepKind = value.kind === "circle" || value.kind === "arrow" || value.kind === "label" ? value.kind : "pointer";
    steps.push({
      id: `step-${index + 1}`,
      kind,
      x: number(value.x),
      y: number(value.y),
      x2: value.x2 === undefined ? undefined : number(value.x2),
      y2: value.y2 === undefined ? undefined : number(value.y2),
      label: (value.label ?? "Look here").slice(0, 80),
      say: (value.say ?? value.label ?? "Look here").slice(0, 180),
      color: value.color && /^#[0-9a-f]{6}$/i.test(value.color) ? value.color : colors[index % colors.length] ?? "#65d6ff",
    });
    index += 1;
  }
  STEP.lastIndex = 0;
  const model = modelMatch ? modelKind(attrs(modelMatch[1] ?? "").kind) : undefined;
  const plan = model ? { mode: "model" as const, title: "Interactive explanation", modelKind: model, steps } : steps.length > 0 ? { mode: "guide" as const, title: "ClickySketch is showing you", steps } : null;
  return { text: raw.replace(DIRECTIVE, "").replace(/[ \t]+\n/g, "\n").trim(), plan };
}

export function clearPlanDirectives(text: string): string {
  return parseVisualResponse(text).text;
}
