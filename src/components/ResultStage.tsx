import { Icon } from "./Icon.tsx";
import { useState } from "react";
import type { Fragment } from "../dna.ts";
import { vertexInk } from "../sim/colors.ts";
import type { GraphSetup } from "../sim/graphs.ts";
import { groupByPath } from "../sim/pool.ts";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { GraphDiagram } from "./GraphDiagram.tsx";
import { PathChips } from "./PathChips.tsx";
import { SequenceView } from "./SequenceView.tsx";

interface Props {
  setup: GraphSetup;
  survivors: Fragment[];
  poolSize: number;
  copies: number;
  onBackToTube: () => void;
  onMoreCopies: () => void;
  onRestart: () => void;
}

export function ResultStage({
  setup,
  survivors,
  poolSize,
  copies,
  onBackToTube,
  onMoreCopies,
  onRestart,
}: Props) {
  const groups = groupByPath(survivors);
  const [selected, setSelected] = useState(0);
  const [copied, setCopied] = useState(false);

  if (!groups.length) {
    return (
      <div className="stage stage-result">
        <section className="card empty-card">
          <div className="empty-icon">∅</div>
          <h1>No paths survived</h1>
          <p className="muted">
            None of the {poolSize.toLocaleString()} fragments made it through all three filters. The
            tube never assembled a Hamiltonian path. This happens: each vertex has several edges to
            choose from, so a full path is a lucky series of collisions. Adleman made up for it with
            about 10<sup>14</sup> molecules.
          </p>
          <ul className="suggestions">
            <li>
              <b>Add more copies</b> (currently {copies}). More strands mean more tries at the right
              chain.
            </li>
            <li>
              <b>Run the tube longer</b> before stopping. Wait until recent joins drops to zero.
            </li>
            <li>
              <b>Use the balanced mix</b>, so vertices don't run out before the edges that need
              them.
            </li>
          </ul>
          <div className="card-actions">
            <button className="btn btn-ghost" onClick={onBackToTube}>
              Back to tube
            </button>
            <button className="btn btn-primary" onClick={onMoreCopies}>
              Try again with {Math.min(300, copies * 2)} copies
            </button>
          </div>
        </section>
      </div>
    );
  }

  const group = groups[Math.min(selected, groups.length - 1)];
  const readout = group.path.map((v) => v.strand.sequence).join("");

  const copy = () => {
    void navigator.clipboard?.writeText(readout).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <div className="stage stage-result">
      <section className="result-hero">
        <div className="result-hero-text">
          <h1>Hamiltonian path found</h1>
          <PathChips path={group.path} size="lg" />
          <p className="muted">
            {survivors.length.toLocaleString()} of {poolSize.toLocaleString()} fragments survived
            {groups.length > 1 ? `, spelling ${groups.length} different paths` : ""}.
          </p>
          {groups.length > 1 && (
            <div className="preset-row">
              {groups.map((g, i) => (
                <button
                  key={g.key}
                  className={`chip-btn ${i === selected ? "chip-btn-active" : ""}`}
                  onClick={() => setSelected(i)}
                >
                  {g.path.map((v) => v.id).join("→")} ×{g.fragments.length}
                </button>
              ))}
            </div>
          )}
          <div className="card-actions left">
            <button className="btn btn-ghost" onClick={onBackToTube}>
              <Icon name="refresh" size={16} />
              Run again
            </button>
            <button className="btn btn-ghost" onClick={onRestart}>
              Try another graph
            </button>
          </div>
        </div>
        <div className="result-graph plot">
          <GraphDiagram key={group.key} setup={setup} highlight={group.path} />
        </div>
      </section>

      <section className="card">
        <h2>The molecule</h2>
        <p className="muted">
          Each edge on the bottom strand connects two consecutive vertices on the top strand.
        </p>
        <div className="result-strand">
          <FragmentStrand fragment={group.representative} half={40} strand={14} labels />
        </div>
        <SequenceView fragment={group.representative} />
      </section>

      <section className="card">
        <div className="readout-head">
          <div>
            <h2>Sequence readout</h2>
            <p className="muted">
              The top strand contains {readout.length} bases, with 20 bases for each vertex in path
              order.
            </p>
          </div>
          <button className="btn" onClick={copy}>
            <Icon name="copy" size={16} />
            {copied ? "Copied" : "Copy sequence"}
          </button>
        </div>
        <p className="readout">
          {group.path.map((v, i) => (
            <span key={i} style={{ color: vertexInk(v.id) }} title={`v${v.id}`}>
              {v.strand.sequence}
            </span>
          ))}
        </p>
      </section>
    </div>
  );
}
