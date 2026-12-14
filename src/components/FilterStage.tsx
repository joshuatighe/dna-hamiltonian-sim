import { Icon } from "./Icon.tsx";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  fragmentToPath,
  getComplimentary,
  hasCorrectLength,
  startAndEndVertexCorrect,
  visitsEveryVertex,
  type Fragment,
  type Graph,
  type Vertex,
} from "../dna.ts";
import { FILTER_COLORS, SURVIVOR_COLOR, vertexColor, vertexInk } from "../sim/colors.ts";
import { groupByPath, pathLabel, type PathGroup } from "../sim/pool.ts";
import { DotPool } from "./DotPool.tsx";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { GelView } from "./GelView.tsx";

interface FilterSpec {
  lab: string;
  short: string;
  test: (path: Vertex[], graph: Graph) => boolean;
  labText: string;
  modelText: string;
}

// Applied in this order. Each takes the vertex path from fragmentToPath.
const FILTERS: FilterSpec[] = [
  {
    lab: "PCR amplification",
    short: "start & end",
    test: startAndEndVertexCorrect,
    labText:
      "Add two primers: one matching the start vertex, one complementary to the end vertex. Each PCR cycle doubles only molecules that run from start to end. After 30 cycles everything else is a trace.",
    modelText: "Keep fragments whose path begins at the start vertex and ends at the end vertex.",
  },
  {
    lab: "Gel electrophoresis",
    short: "length",
    test: hasCorrectLength,
    labText:
      "Load the PCR product into an agarose gel and apply a voltage. DNA is negatively charged and crawls toward the + pole; short molecules move fastest. Cut out the band at n × 20 bp.",
    modelText: "Keep fragments whose path has exactly as many vertices as the graph.",
  },
  {
    lab: "Affinity purification",
    short: "every vertex",
    test: visitsEveryVertex,
    labText:
      "Melt the DNA into single strands. For each vertex in turn, pass it over magnetic beads carrying that vertex's complement and keep what sticks. A strand that survives every round contains every vertex.",
    modelText: "Keep fragments whose path includes every vertex of the graph.",
  },
];

interface Props {
  graph: Graph;
  pool: Fragment[];
  onBack: () => void;
  onResult: (survivors: Fragment[]) => void;
}

const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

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

function Primers({ graph }: { graph: Graph }) {
  return (
    <div className="primers">
      <div>
        <span className="primer-label">forward primer = v{graph.start.id}</span>
        <code style={{ color: vertexInk(graph.start.id) }}>{graph.start.strand.sequence}</code>
      </div>
      <div>
        <span className="primer-label">reverse primer = complement of v{graph.end.id}</span>
        <code style={{ color: vertexInk(graph.end.id) }}>
          {getComplimentary(graph.end.strand.sequence)}
        </code>
      </div>
    </div>
  );
}

function Beads({ graph }: { graph: Graph }) {
  return (
    <div className="beads">
      {graph.vertices.map((v) => (
        <div key={v.id} className="bead" title={`probe: ${getComplimentary(v.strand.sequence)}`}>
          <span className="bead-ball" style={{ borderColor: vertexColor(v.id) }}>
            v{v.id}
          </span>
          <code>{getComplimentary(v.strand.sequence).slice(0, 8)}…</code>
        </div>
      ))}
    </div>
  );
}

export function FilterStage({ graph, pool, onBack, onResult }: Props) {
  const [revealed, setRevealed] = useState(0);
  const [auto, setAuto] = useState(false);

  // Run every filter up front; the UI reveals them one at a time
  const run = useMemo(() => {
    const paths = pool.map((f) => fragmentToPath(f));
    const removedAt = new Int8Array(pool.length).fill(3);
    let current = pool.map((_, i) => i);
    const stages = FILTERS.map((filter, s) => {
      const kept: number[] = [];
      const removed: number[] = [];
      for (const i of current) (filter.test(paths[i], graph) ? kept : removed).push(i);
      for (const i of removed) removedAt[i] = s;
      current = kept;
      return {
        kept,
        removed,
        keptGroups: groupByPath(kept.map((i) => pool[i])),
        removedGroups: groupByPath(removed.map((i) => pool[i])),
      };
    });
    const counts = [pool.length, ...stages.map((s) => s.kept.length)];
    return { paths, removedAt, stages, counts, order: shuffled(pool.length) };
  }, [pool, graph]);

  useEffect(() => {
    if (!auto || revealed >= FILTERS.length) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), revealed === 0 ? 150 : 1400);
    return () => clearTimeout(t);
  }, [auto, revealed]);

  const done = revealed === FILTERS.length;
  const survivors = run.stages[FILTERS.length - 1].kept.map((i) => pool[i]);
  const V = graph.vertices.length;
  const basesPerVertex = graph.start.strand.sequence.length;

  const visuals: ReactNode[] = [
    <Primers key="pcr" graph={graph} />,
    <GelView
      key="gel"
      lengths={revealed >= 1 ? run.stages[0].kept.map((i) => run.paths[i].length) : []}
      target={V}
      basesPerVertex={basesPerVertex}
    />,
    <Beads key="affinity" graph={graph} />,
  ];

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Filter fragments</h1>
          <p>Keep paths with the right endpoints, length and set of vertices.</p>
        </div>
        <div className="funnel-actions">
          <button className="btn btn-ghost" onClick={onBack}>
            Back to tube
          </button>
          {!done && (
            <>
              <button className="btn" onClick={() => setAuto(true)} disabled={auto}>
                Run all
              </button>
              <button
                className="btn btn-primary"
                onClick={() => setRevealed((r) => r + 1)}
                disabled={auto}
              >
                Run {FILTERS[revealed].lab.split(" ")[0]} <Icon name="arrow" />
              </button>
            </>
          )}
          {done && (
            <button className="btn btn-primary" onClick={() => onResult(survivors)}>
              See result <Icon name="arrow" />
            </button>
          )}
        </div>
      </div>
      <div className="stage stage-filter">
        <section className="card funnel-card">
          <div className="funnel">
            <div className="funnel-step">
              <span className="funnel-num">{run.counts[0].toLocaleString()}</span>
              <span className="funnel-label">in the tube</span>
            </div>
            {FILTERS.map((f, s) => (
              <div key={s} className="funnel-pair">
                <span className="funnel-arrow" style={{ color: FILTER_COLORS[s] }}>
                  →<span className="funnel-arrow-label">{f.lab.split(" ")[0]}</span>
                </span>
                <div className={`funnel-step ${s < revealed ? "" : "funnel-pending"}`}>
                  <span
                    className="funnel-num"
                    style={{
                      color:
                        s === 2 && s < revealed
                          ? run.counts[3] > 0
                            ? SURVIVOR_COLOR
                            : "var(--accent)"
                          : undefined,
                    }}
                  >
                    {s < revealed ? run.counts[s + 1].toLocaleString() : "?"}
                  </span>
                  <span className="funnel-label">{f.short}</span>
                </div>
              </div>
            ))}
          </div>

          <DotPool removedAt={run.removedAt} order={run.order} revealed={revealed} />
          <div className="dot-legend">
            <span>
              <i className="dot" style={{ background: "#93958c" }} /> one fragment
            </span>
            {FILTERS.map((f, s) => (
              <span key={s} className={s < revealed ? "" : "muted"}>
                <i className="dot" style={{ background: FILTER_COLORS[s] }} /> removed by {f.lab}
                {s < revealed && ` (${run.stages[s].removed.length.toLocaleString()})`}
              </span>
            ))}
            {done && (
              <span>
                <i className="dot" style={{ background: SURVIVOR_COLOR }} /> survivor (
                {survivors.length})
              </span>
            )}
          </div>
        </section>

        <div className="filter-cards">
          {FILTERS.map((f, s) => {
            const active = s < revealed;
            const stage = run.stages[s];
            return (
              <section
                key={s}
                className={`card filter-card ${active ? "filter-card-on" : "filter-card-off"}`}
                style={{ ["--filter" as string]: FILTER_COLORS[s] }}
              >
                <header className="filter-head">
                  <span className="filter-num">{s + 1}</span>
                  <h2>{f.lab}</h2>
                  {active && (
                    <span className="filter-counts">
                      {run.counts[s].toLocaleString()} → <b>{run.counts[s + 1].toLocaleString()}</b>
                    </span>
                  )}
                </header>
                <p className="lab-text">{f.labText}</p>
                <p className="model-text">
                  <b>In the model:</b> {f.modelText}
                </p>
                <div className="filter-visual">{visuals[s]}</div>
                {active ? (
                  <div className="filter-lists">
                    <div>
                      <h4 style={{ color: FILTER_COLORS[s] }}>
                        Removed · {stage.removed.length.toLocaleString()}
                      </h4>
                      <GroupList groups={stage.removedGroups} empty="Nothing removed." />
                    </div>
                    <div>
                      <h4 style={{ color: s === 2 ? SURVIVOR_COLOR : undefined }}>
                        Kept · {stage.kept.length.toLocaleString()}
                      </h4>
                      <GroupList groups={stage.keptGroups} limit={4} empty="Nothing left." />
                    </div>
                  </div>
                ) : (
                  <p className="muted small filter-wait">
                    {s === revealed ? "Ready to run" : "Waiting for the previous step…"}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
