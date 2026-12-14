import { useRef, useState } from "react";
import type { Edge } from "../dna.ts";
import { vertexColor, vertexInk } from "../sim/colors.ts";
import { PRESETS, type GraphSetup, type PresetId } from "../sim/graphs.ts";
import { GraphDiagram } from "./GraphDiagram.tsx";
import { Icon } from "./Icon.tsx";

interface Props {
  setup: GraphSetup;
  onPreset: (id: PresetId) => void;
  onNext: () => void;
}

// Each column is one base. The two halves of the edge line up with the
// corresponding vertex halves, including when the diagram scales down.
function Bridge({ edge }: { edge: Edge }) {
  const { from, to, strand } = edge;
  const inset = 10;
  const pitch = (200 - 2 * inset) / (from.strand.sequence.length - 1);
  const baseX = (vertex: number, column: number) => vertex * 200 + inset + column * pitch;
  const edgeOffset = (vertex: number) => (vertex === 0 ? from.strand.firstHalf.length : 0);
  return (
    <svg
      viewBox="0 0 400 114"
      className="bridge"
      role="img"
      aria-label={`Edge from vertex ${from.id} to ${to.id} with paired bases`}
    >
      {[from, to].map((v, i) => (
        <g key={v.id} fill={vertexInk(v.id)} textAnchor="middle">
          <text x={100 + i * 200} y="14">
            v{v.id}
          </text>
          <rect
            x={2 + i * 200}
            y="22"
            width="196"
            height="26"
            rx="4"
            fill={vertexColor(v.id)}
            fillOpacity=".16"
          />
          <rect
            x={baseX(i, edgeOffset(i)) - inset + 2}
            y="66"
            width={196 - from.strand.firstHalf.length * pitch}
            height="26"
            rx="3"
            fill={vertexColor(v.id)}
            fillOpacity=".25"
          />
          {Array.from(v.strand.sequence, (base, j) => (
            <text key={j} x={baseX(i, j)} y="40">
              {base}
            </text>
          ))}
          {Array.from(i ? strand.secondHalf : strand.firstHalf, (base, j) => (
            <g key={j} transform={`translate(${baseX(i, edgeOffset(i) + j)},0)`}>
              <path d="M0 50v14" stroke="currentColor" opacity=".42" />
              <text y="84">{base}</text>
            </g>
          ))}
        </g>
      ))}
      <text x="200" y="110" textAnchor="middle" fill="currentColor">
        e{from.id}
        {to.id}
      </text>
    </svg>
  );
}

function Encoding({ setup }: { setup: GraphSetup }) {
  const { graph } = setup;
  const edges = graph.getAllEdges();
  const [showEdges, setShowEdges] = useState(false);
  const [selection, setSelection] = useState<Edge>();
  const selected = selection && edges.includes(selection) ? selection : edges[0];
  return (
    <section className="encoding">
      <h2>DNA encoding</h2>
      <p>
        Each vertex gets a random 20-base strand. An edge pairs with the second half of one vertex
        and the first half of the next.
      </p>
      <Bridge edge={selected} />
      <div className="strand-tabs" role="group" aria-label="Strands">
        <button aria-pressed={!showEdges} onClick={() => setShowEdges(false)}>
          Vertices <span>{graph.vertices.length}</span>
        </button>
        <button aria-pressed={showEdges} onClick={() => setShowEdges(true)}>
          Edges <span>{edges.length}</span>
        </button>
      </div>
      <ul className="strand-list" key={showEdges ? "edges" : "vertices"}>
        {showEdges
          ? edges.map((e, i) => (
              <li key={i}>
                <button
                  aria-pressed={e === selected}
                  onClick={() => setSelection(e)}
                  title="Inspect this edge"
                >
                  <span className="strand-name">
                    <span className="split">
                      <i style={{ background: vertexColor(e.from.id) }} />
                      <i style={{ background: vertexColor(e.to.id) }} />
                    </span>
                    e{e.from.id}
                    {e.to.id}
                  </span>
                  <code>
                    {e.strand.firstHalf}
                    <span>·</span>
                    {e.strand.secondHalf}
                  </code>
                  <small>
                    {e.from.id} → {e.to.id}
                  </small>
                </button>
              </li>
            ))
          : graph.vertices.map((v) => (
              <li key={v.id} className="vertex-row">
                <span className="strand-name">
                  <i className="swatch" style={{ background: vertexColor(v.id) }} />v{v.id}
                </span>
                <code>
                  {v.strand.firstHalf}
                  <span>·</span>
                  {v.strand.secondHalf}
                </code>
                <small>{v === graph.start ? "Start" : v === graph.end ? "End" : ""}</small>
              </li>
            ))}
      </ul>
    </section>
  );
}

export function GraphStage({ setup, onPreset, onNext }: Props) {
  const { graph, preset } = setup;
  const expanded = useRef<HTMLDialogElement>(null);
  const current = PRESETS.find((p) => p.id === preset)!;
  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Graph setup</h1>
          <p>
            Find a Hamiltonian path from {graph.start.id} to {graph.end.id} that visits every vertex
            exactly once.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onNext}>
          Pour into tube <Icon name="arrow" />
        </button>
      </div>
      <div className="stage stage-graph">
        <section className="graph-card">
          <div className="graph-tools">
            <label className="preset">
              <Icon name="graph" />
              <select
                aria-label="Graph preset"
                value={preset}
                onChange={(e) => onPreset(e.target.value as PresetId)}
              >
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <Icon name="chevron" size={16} />
            </label>
            <button
              className="tool"
              onClick={() => onPreset(preset)}
              title={preset === "random" ? "Generate new graph" : "Regenerate DNA sequences"}
            >
              <Icon name="refresh" size={16} />
            </button>
            <span className="toolbar-spacer" />
            <span className="counts">
              {graph.vertices.length} vertices <span>·</span> {graph.getAllEdges().length} edges
            </span>
            <button
              className="tool"
              aria-label="Expand graph"
              onClick={() => expanded.current?.showModal()}
            >
              <Icon name="expand" />
            </button>
          </div>
          <div className="plot">
            <GraphDiagram setup={setup} />
          </div>
          <div className="caption">
            <Icon name="info" size={16} />
            {current.blurb}
          </div>
          <dialog className="graph-dialog" ref={expanded} aria-label="Expanded graph">
            <div className="dialog-head">
              <h2>
                {current.name} · {graph.vertices.length} vertices
              </h2>
              <button
                className="tool"
                aria-label="Close graph"
                onClick={() => expanded.current?.close()}
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="plot">
              <GraphDiagram setup={setup} />
            </div>
          </dialog>
        </section>
        <Encoding key={preset} setup={setup} />
      </div>
    </>
  );
}
