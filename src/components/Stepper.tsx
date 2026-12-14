import { STAGES, type Stage } from "../stages.ts";

interface Props {
  stage: Stage;
  reachable: Record<Stage, boolean>;
  onSelect: (stage: Stage) => void;
}

export function Stepper({ stage, reachable, onSelect }: Props) {
  const current = STAGES.findIndex((s) => s.id === stage);
  return (
    <nav className="stepper">
      {STAGES.map((s, i) => (
        <button
          key={s.id}
          className={`step ${s.id === stage ? "step-active" : ""} ${i < current ? "step-done" : ""}`}
          disabled={!reachable[s.id]}
          onClick={() => onSelect(s.id)}
          title={s.hint}
        >
          <span className="step-num">{i + 1}</span>
          <span className="step-text">
            <span className="step-label">{s.label}</span>
            <span className="step-hint">{s.hint}</span>
          </span>
        </button>
      ))}
    </nav>
  );
}
