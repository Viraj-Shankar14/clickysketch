export type LessonKind = "atom" | "solar-system" | "jet-engine" | "circuit";

export interface LessonNode {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  color: string;
  radius?: number;
}

export interface LessonEdge {
  from: string;
  to: string;
  color: string;
  dashed?: boolean;
}

export interface VisualLesson {
  kind: LessonKind;
  title: string;
  subtitle: string;
  takeaway: string;
  nodes: LessonNode[];
  edges: LessonEdge[];
}

const atom: VisualLesson = {
  kind: "atom",
  title: "Atom explorer",
  subtitle: "A simplified 3D view of a nucleus and electron shells",
  takeaway: "The nucleus is dense and positive; electrons occupy regions around it rather than fixed circular tracks.",
  nodes: [
    { id: "p1", label: "Proton", x: 0, y: 0, z: 0, color: "#ff6b5f", radius: 18 },
    { id: "n1", label: "Neutron", x: 0.7, y: 0.4, z: 0.2, color: "#ffd166", radius: 16 },
    { id: "e1", label: "Electron", x: 2.7, y: 0.2, z: 0.4, color: "#65d6ff", radius: 11 },
    { id: "e2", label: "Electron", x: -2.2, y: -0.7, z: -0.2, color: "#65d6ff", radius: 11 },
    { id: "e3", label: "Electron", x: 0.1, y: 2.5, z: 0.7, color: "#65d6ff", radius: 11 },
  ],
  edges: [],
};

const solarSystem: VisualLesson = {
  kind: "solar-system",
  title: "Orbital mechanics",
  subtitle: "A not-to-scale 3D sketch of a star, planets, and orbital planes",
  takeaway: "Gravity keeps planets in curved paths: forward motion carries them on while the star continually changes their direction.",
  nodes: [
    { id: "sun", label: "Star", x: 0, y: 0, z: 0, color: "#ffc857", radius: 27 },
    { id: "earth", label: "Planet", x: 3.0, y: 0, z: 0.3, color: "#57b7ff", radius: 14 },
    { id: "moon", label: "Moon", x: 3.8, y: 0.4, z: 0.6, color: "#d6dde7", radius: 7 },
  ],
  edges: [{ from: "earth", to: "moon", color: "#b7c2d2", dashed: true }],
};

const jetEngine: VisualLesson = {
  kind: "jet-engine",
  title: "Jet engine flow",
  subtitle: "A cutaway-style 3D model of the four main stages",
  takeaway: "Air is compressed, mixed with fuel and burned, then expanded through the turbine and nozzle to make thrust.",
  nodes: [
    { id: "fan", label: "Fan", x: -3.5, y: 0, z: 0, color: "#65d6ff", radius: 17 },
    { id: "compressor", label: "Compressor", x: -1.3, y: 0, z: 0, color: "#8de38f", radius: 18 },
    { id: "combustor", label: "Combustor", x: 0.8, y: 0, z: 0, color: "#ff8c69", radius: 20 },
    { id: "turbine", label: "Turbine", x: 2.4, y: 0, z: 0, color: "#c69cff", radius: 16 },
    { id: "nozzle", label: "Nozzle", x: 4.0, y: 0, z: 0, color: "#ffd166", radius: 15 },
  ],
  edges: [
    { from: "fan", to: "compressor", color: "#65d6ff" },
    { from: "compressor", to: "combustor", color: "#8de38f" },
    { from: "combustor", to: "turbine", color: "#ff8c69" },
    { from: "turbine", to: "nozzle", color: "#ffd166" },
  ],
};

const circuit: VisualLesson = {
  kind: "circuit",
  title: "Simple circuit",
  subtitle: "A rotatable 3D teaching model of current through a loop",
  takeaway: "A closed path lets charge move: the source provides potential difference, the resistor transforms energy, and the LED emits light.",
  nodes: [
    { id: "battery", label: "Battery", x: -2.7, y: 0, z: 0, color: "#ffd166", radius: 19 },
    { id: "resistor", label: "Resistor", x: 0, y: 1.7, z: 0.3, color: "#ff8c69", radius: 16 },
    { id: "led", label: "LED", x: 2.7, y: 0, z: -0.2, color: "#65d6ff", radius: 17 },
    { id: "switch", label: "Switch", x: 0, y: -1.7, z: 0, color: "#8de38f", radius: 16 },
  ],
  edges: [
    { from: "battery", to: "resistor", color: "#ffd166" },
    { from: "resistor", to: "led", color: "#ff8c69" },
    { from: "led", to: "switch", color: "#65d6ff" },
    { from: "switch", to: "battery", color: "#8de38f" },
  ],
};

const LESSONS = [atom, solarSystem, jetEngine, circuit];

/**
 * Keeps visual generation intentional: only concepts with a useful spatial model open the stage.
 * The AI still answers normally for every other question.
 */
export function inferVisualLesson(question: string): VisualLesson | null {
  const text = question.toLocaleLowerCase();
  if (/jet engine|turbine|compressor|combustion engine/.test(text)) return jetEngine;
  if (/circuit|voltage|current|resistor|transistor|led|electricity/.test(text)) return circuit;
  if (/solar system|planet|orbit|gravity|moon/.test(text)) return solarSystem;
  if (/atom|electron|proton|neutron|molecule|chemistry/.test(text)) return atom;
  return null;
}

export function lessonByKind(kind: LessonKind): VisualLesson {
  return LESSONS.find((lesson) => lesson.kind === kind) ?? atom;
}
