import { STAGES, type Stage } from "../stages.ts";

interface Props {
  stage: Stage;
  reachable: Record<Stage, boolean>;
  onSelect: (stage: Stage) => void;
}

export function Stepper({ stage, reachable, onSelect }: Props) {
  return (
    <nav className="stepper" aria-label="Experiment stages">
      {STAGES.map((s, i) => (
        <button
          key={s.id}
          className={`step ${s.id === stage ? "step-active" : ""}`}
          aria-current={s.id === stage ? "step" : undefined}
          disabled={!reachable[s.id]}
          onClick={() => onSelect(s.id)}
          title={s.hint}
        >
          <span className="step-num">0{i + 1}</span>
          {s.label}
        </button>
      ))}
    </nav>
  );
}
