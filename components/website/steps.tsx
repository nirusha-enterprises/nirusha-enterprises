import type { Step } from "@/lib/content/types";
import { Reveal } from "./motion";

/** Cards for a process (numbered) or a list of benefits. */
export function StepCards({ steps, numbered }: { steps: Step[]; numbered: boolean }) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className="steps" style={{ "--n": Math.min(steps.length, 4) } as React.CSSProperties}>
      {steps.map((s, i) => (
        <Reveal as="li" key={s.id} delay={Math.min(i, 4) * 0.08}>
          {numbered && <span className="num serif" aria-hidden>{String(i + 1).padStart(2, "0")}</span>}
          <h3 className="serif">{s.title}</h3>
          {s.text && <p>{s.text}</p>}
        </Reveal>
      ))}
    </List>
  );
}
