import { useMemo, useState } from "react";
import type { LessonNode, VisualLesson } from "../../visual/lesson";
import "./visual-stage.css";

interface Point {
  x: number;
  y: number;
  scale: number;
  depth: number;
}

function project(node: LessonNode, yaw: number, pitch: number, zoom: number): Point {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = node.x * cy - node.z * sy;
  const z1 = node.x * sy + node.z * cy;
  const y1 = node.y * cp - z1 * sp;
  const z2 = node.y * sp + z1 * cp;
  const perspective = 1 / (1 + z2 * 0.055);
  return { x: 50 + x1 * 7.7 * perspective * zoom, y: 50 - y1 * 7.7 * perspective * zoom, scale: perspective, depth: z2 };
}

function nodeMap(lesson: VisualLesson): Map<string, LessonNode> {
  return new Map(lesson.nodes.map((node) => [node.id, node]));
}

export function VisualStage({ lesson, onClose }: { lesson: VisualLesson; onClose: () => void }) {
  const [yaw, setYaw] = useState(-0.35);
  const [pitch, setPitch] = useState(0.22);
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [last, setLast] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState<string | null>(null);
  const nodes = useMemo(() => nodeMap(lesson), [lesson]);
  const points = useMemo(() => new Map(lesson.nodes.map((node) => [node.id, project(node, yaw, pitch, zoom)])), [lesson, pitch, yaw, zoom]);
  const selectedNode = selected ? nodes.get(selected) : undefined;

  return (
    <section className="visual-stage px" aria-label={`${lesson.title} interactive visual lesson`}>
      <header className="visual-stage__header">
        <div>
          <div className="visual-stage__eyebrow">VISUAL LESSON / {lesson.kind.toUpperCase()}</div>
          <h2>{lesson.title}</h2>
          <p>{lesson.subtitle}</p>
        </div>
        <button type="button" className="visual-stage__close" onClick={onClose} aria-label="Close visual lesson">×</button>
      </header>
      <div
        className={dragging ? "visual-stage__scene is-dragging" : "visual-stage__scene"}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          setLast({ x: event.clientX, y: event.clientY });
        }}
        onPointerMove={(event) => {
          if (!dragging) return;
          setYaw((value) => value + (event.clientX - last.x) * 0.012);
          setPitch((value) => Math.max(-1, Math.min(1, value + (event.clientY - last.y) * 0.012)));
          setLast({ x: event.clientX, y: event.clientY });
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onWheel={(event) => {
          event.preventDefault();
          setZoom((value) => Math.max(0.65, Math.min(1.7, value - event.deltaY * 0.001)));
        }}
      >
        <div className="visual-stage__grid" />
        <svg viewBox="0 0 100 100" role="img" aria-label="Rotatable 3D diagram">
          <g className="visual-stage__edges">
            {lesson.edges.map((edge) => {
              const from = points.get(edge.from);
              const to = points.get(edge.to);
              if (!from || !to) return null;
              return <line key={`${edge.from}-${edge.to}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={edge.color} strokeDasharray={edge.dashed ? "1.2 1.2" : undefined} />;
            })}
          </g>
          {[...lesson.nodes].sort((a, b) => (points.get(a.id)?.depth ?? 0) - (points.get(b.id)?.depth ?? 0)).map((node) => {
            const point = points.get(node.id);
            if (!point) return null;
            const radius = (node.radius ?? 15) * 0.22 * point.scale;
            const isSelected = selected === node.id;
            return (
              <g key={node.id} className={isSelected ? "visual-stage__node is-selected" : "visual-stage__node"} onClick={(event) => { event.stopPropagation(); setSelected(node.id); }}>
                <circle cx={point.x} cy={point.y} r={radius + 1.8} fill="rgba(9, 20, 43, .85)" />
                <circle cx={point.x} cy={point.y} r={radius} fill={node.color} />
                <circle cx={point.x - radius * 0.3} cy={point.y - radius * 0.35} r={Math.max(0.8, radius * 0.18)} fill="rgba(255,255,255,.75)" />
                <text x={point.x} y={point.y + radius + 4.5} textAnchor="middle">{node.label}</text>
              </g>
            );
          })}
        </svg>
        <div className="visual-stage__hint">DRAG TO ROTATE · SCROLL TO ZOOM</div>
        {selectedNode ? <div className="visual-stage__callout"><strong>{selectedNode.label}</strong><button type="button" onClick={() => setSelected(null)}>dismiss</button></div> : null}
        <div className="visual-stage__zoom" aria-label="Zoom controls">
          <button type="button" onClick={() => setZoom((value) => Math.min(1.7, value + 0.1))}>+</button>
          <button type="button" onClick={() => setZoom((value) => Math.max(0.65, value - 0.1))}>−</button>
        </div>
      </div>
      <div className="visual-stage__takeaway"><span>KEY IDEA</span><p>{lesson.takeaway}</p></div>
    </section>
  );
}
