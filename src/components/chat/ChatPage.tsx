import { useEffect, useRef } from "react";
import { useAssistantStore } from "../../stores/assistantStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { emitEvent } from "../../services/desktopBridge";
import { Composer } from "./Composer";
import { MessageBubble } from "./MessageBubble";
import { Welcome } from "./Welcome";
import { VisualStage } from "../visual/VisualStage";

export function ChatPage({ onOpenSettings }: { onOpenSettings: () => void }) {
  const items = useAssistantStore((state) => state.items);
  const visualLesson = useAssistantStore((state) => state.visualLesson);
  const setVisualLesson = useAssistantStore((state) => state.setVisualLesson);
  const visualPlan = useAssistantStore((state) => state.visualPlan);
  const setVisualPlan = useAssistantStore((state) => state.setVisualPlan);
  const stopGuide = (): void => {
    setVisualPlan(null);
    void emitEvent("visual-plan", null);
  };
  const apiKey = useSettingsStore((state) => state.apiKey);
  const mic = useAssistantStore((state) => state.mic);
  const pane = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = pane.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [items]);

  const empty = items.length === 0;
  const needsSetup = apiKey.trim() === "" || mic !== "granted";

  return (
    <div className="chat">
      <div ref={pane} className={empty ? "chat__pane chat__pane--empty px px--sunken" : "chat__pane px px--sunken"}>
        {empty ? (
          needsSetup ? (
            <Welcome hasKey={apiKey.trim() !== ""} onOpenSettings={onOpenSettings} />
          ) : (
            <section className="welcome px">
              <h2>Ready when you are</h2>
              <p>Hold the hotkey and ask about whatever is on your screen, or type below.</p>
            </section>
          )
        ) : (
          items.map((item) => <MessageBubble key={item.id} item={item} />)
        )}
        {visualLesson ? <VisualStage lesson={visualLesson} onClose={() => setVisualLesson(null)} /> : null}
        {visualPlan ? (
          <div className="guide-card px">
            <span className="guide-card__pulse" aria-hidden="true" />
            <div>
              <strong>{visualPlan.mode === "model" ? "Interactive explanation ready" : visualPlan.title}</strong>
              <p>{visualPlan.mode === "model" ? "ClickySketch is showing the parts on your screen while it explains." : "Look for the glowing pointer and follow each step on your screen."}</p>
            </div>
            <button type="button" onClick={stopGuide}>Stop guide</button>
          </div>
        ) : null}
      </div>
      <Composer />
    </div>
  );
}
