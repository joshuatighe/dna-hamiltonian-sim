import { useEffect, useMemo, useState } from "react";
import {
  fragmentToPath,
  hasCorrectLength,
  startAndEndVertexCorrect,
  visitsEveryVertex,
  type Fragment,
  type Graph,
} from "../dna.ts";
import { groupByPath, pathLabel, type PathGroup } from "../sim/pool.ts";
import type { Particle, TubeSnapshot } from "../sim/tube.ts";
import { FragmentInspector } from "./FragmentInspector.tsx";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { FrozenTube } from "./FrozenTube.tsx";
import { Icon } from "./Icon.tsx";

const FILTERS = [
  {
    name: "PCR amplification",
    action: "Run PCR",
    test: startAndEndVertexCorrect,
    rule: "Keep fragments whose path begins at the start vertex and ends at the end vertex.",
  },
  {
    name: "Gel electrophoresis",
    action: "Run gel",
    test: hasCorrectLength,
    rule: "Keep fragments whose path has exactly as many vertices as the graph.",
  },
  {
    name: "Affinity purification",
    action: "Run affinity",
    test: visitsEveryVertex,
    rule: "Keep fragments whose path includes every vertex of the graph.",
  },
];

interface Props {
  graph: Graph;
  snapshot: TubeSnapshot;
  onBack: () => void;
  onResult: (survivors: Fragment[]) => void;
}

function GroupList({
  groups,
  limit = 6,
  empty,
}: {
  groups: PathGroup[];
  limit?: number;
  empty: string;
}) {
  if (!groups.length) return <p className="muted small">{empty}</p>;
  const rest = groups.slice(limit).reduce((sum, g) => sum + g.fragments.length, 0);
  return (
    <ul className="group-list">
      {groups.slice(0, limit).map((g) => (
        <li key={g.key}>
          <span className="group-count">×{g.fragments.length}</span>
          <span className="group-path">{pathLabel(g.path)}</span>
          <span className="group-strand">
            <FragmentStrand fragment={g.representative} half={6} strand={4} />
          </span>
        </li>
      ))}
      {rest > 0 && (
        <li className="muted small group-more">
          … and {rest.toLocaleString()} more in {groups.length - limit} other paths
        </li>
      )}
    </ul>
  );
}

export function FilterStage({ graph, snapshot, onBack, onResult }: Props) {
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  const [hovered, setHovered] = useState<Particle | null>(null);

  // Keep the original particles throughout, including any duplicate paths.
  const stages = useMemo(() => {
    let current = snapshot.particles;
    return FILTERS.map(({ test }) => {
      const kept: Particle[] = [];
      const removed: Particle[] = [];
      for (const particle of current) {
        const matches = test(fragmentToPath(particle.fragment), graph);
        (matches ? kept : removed).push(particle);
      }
      current = kept;
      return {
        kept,
        removed,
        keptGroups: groupByPath(kept.map((p) => p.fragment)),
        removedGroups: groupByPath(removed.map((p) => p.fragment)),
      };
    });
  }, [snapshot, graph]);

  const done = step === FILTERS.length;
  const last = stages[step - 1];
  const remaining = last?.kept ?? snapshot.particles;
  const inspected = hovered && remaining.includes(hovered) ? hovered : null;
  const totalRemoved = snapshot.particles.length - remaining.length;

  useEffect(() => {
    if (!auto || done) return;
    const timer = setTimeout(() => setStep((s) => s + 1), 1400);
    return () => clearTimeout(timer);
  }, [auto, done, step]);

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Filter fragments</h1>
          <p>The tube is frozen. Each filter removes fragments that fail its rule.</p>
        </div>
        <div className="filter-actions">
          <button className="btn btn-ghost" onClick={onBack}>
            Back to tube
          </button>
          {done ? (
            <button
              className="btn btn-primary"
              onClick={() => onResult(remaining.map((p) => p.fragment))}
            >
              See result <Icon name="arrow" />
            </button>
          ) : (
            <>
              <button
                className="btn"
                onClick={() => {
                  setAuto(true);
                  setStep(step + 1);
                }}
                disabled={auto}
              >
                Run all
              </button>
              <button className="btn btn-primary" onClick={() => setStep(step + 1)} disabled={auto}>
                {FILTERS[step].action} <Icon name="arrow" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="stage stage-tube">
        <section>
          <div className="filter-status" role="status">
            <span>
              <strong>{remaining.length.toLocaleString()}</strong> of{" "}
              {snapshot.particles.length.toLocaleString()} fragments remaining
            </span>
            {last && <span>{totalRemoved.toLocaleString()} removed in total</span>}
          </div>
          <FrozenTube
            snapshot={snapshot}
            kept={remaining}
            removed={last?.removed}
            step={step}
            hoverId={inspected?.id ?? null}
            onInspect={setHovered}
          />
        </section>
        <aside className="tube-side filter-side">
          <ol className="filter-steps">
            {FILTERS.map((filter, i) => {
              const { kept, removed, keptGroups, removedGroups } = stages[i];
              return (
                <li key={filter.name} aria-current={step === i ? "step" : undefined}>
                  <h2>
                    <span>0{i + 1}</span>
                    {filter.name}
                  </h2>
                  <p>{filter.rule}</p>
                  {i < step && (
                    <details>
                      <summary>
                        {kept.length.toLocaleString()} kept · {removed.length.toLocaleString()}{" "}
                        removed
                      </summary>
                      <h4>Kept</h4>
                      <GroupList groups={keptGroups} empty="None kept." />
                      <h4>Removed</h4>
                      <GroupList groups={removedGroups} empty="None removed." />
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
          {remaining.length > 0 && (
            <FragmentInspector graph={graph} fragment={inspected?.fragment ?? null} />
          )}
        </aside>
      </div>
    </>
  );
}
