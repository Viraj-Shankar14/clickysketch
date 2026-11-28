import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import { VisualStage } from "./VisualStage";
import type { VisualPlan, VisualStep } from "../../visual/plan";
import { lessonByKind } from "../../visual/lesson";
import "./visual-guide.css";

function styleFor(step: VisualStep): CSSProperties {
  return { left: `${step.x * 100}%`, top: `${step.y * 100}%`, borderColor: step.color, color: step.color };
}

export function VisualGuideOverlay({ plan, onClose }: { plan: VisualPlan; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const current = plan.steps[step];
  const hasSteps = plan.steps.length > 0;
  useEffect(() => setStep(0), [plan]);
  useEffect(() => {
    if (!hasSteps || plan.steps.length < 2) return undefined;
    const timer = window.setInterval(() => setStep((value) => (value + 1) % plan.steps.length), 4200);
    return () => window.clearInterval(timer);
  }, [hasSteps, plan.steps.length]);
  const arrow = useMemo(() => {
    if (!current || current.kind !== "arrow" || current.x2 === undefined || current.y2 === undefined) return null;
    return { left: `${Math.min(current.x, current.x2) * 100}%`, top: `${Math.min(current.y, current.y2) * 100}%`, width: `${Math.abs(current.x2 - current.x) * 100}%`, transform: `rotate(${Math.atan2(current.y2 - current.y, current.x2 - current.x) * 180 / Math.PI}deg)`, borderColor: current.color };
  }, [current]);
  if (!current && plan.mode !== "model") return null;
  return (
    <div className="visual-guide" aria-label="ClickySketch screen guidance">
      {plan.mode === "model" && plan.modelKind ? (
        <div className="visual-guide__model" data-hit data-hit-pad="6">
          <VisualStage lesson={lessonByKind(plan.modelKind)} onClose={onClose} />
        </div>
      ) : null}
      {current ? <div className={`visual-guide__step visual-guide__step--${current.kind}`} style={styleFor(current)}>
        <span className="visual-guide__dot" />
        <span className="visual-guide__label">{current.label}</span>
      </div> : null}
      {arrow ? <div className="visual-guide__arrow" style={arrow}><i /></div> : null}
      {current ? <div className="visual-guide__caption">
        <span className="visual-guide__caption-mark">CLICKY</span>
        <span>{current.say}</span>
        <button type="button" data-hit data-hit-pad="8" onClick={onClose} aria-label="Close guidance">×</button>
        {plan.steps.length > 1 ? <button type="button" data-hit data-hit-pad="8" onClick={() => setStep((value) => (value + 1) % plan.steps.length)} aria-label="Next guidance step">→</button> : null}
      </div> : null}
    </div>
  );
}
