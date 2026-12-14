import { canJoin, join, type Fragment } from "../dna.ts";
import { vertexColor } from "../sim/colors.ts";
import { PRESETS, type GraphSetup, type PresetId } from "../sim/graphs.ts";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { GraphDiagram } from "./GraphDiagram.tsx";
import { SequenceView } from "./SequenceView.tsx";

interface Props {
  setup: GraphSetup;
  onPreset: (id: PresetId) => void;
  onNext: () => void;
}

// Build "start vertex + first edge out of it + that edge's target" with
// dna.ts's own canJoin/join, to show how an edge splints two vertices.
const demoFragment = (setup: GraphSetup): Fragment | null => {
  const u = setup.graph.start;
  const e = u.edges[0];
  if (!e) return null;
  const ue = canJoin([u], [e]) ? join([u], [e]) : null;
  if (!ue || !canJoin(ue, [e.to])) return null;
  return join(ue, [e.to]);
};

export function GraphStage({ setup, onPreset, onNext }: Props) {
  const { graph } = setup;
  const edges = graph.getAllEdges();
  const demo = demoFragment(setup);
  const preset = PRESETS.find((p) => p.id === setup.preset)!;

  return (
    <div className="stage stage-graph">
      <section className="card graph-card">
        <header className="card-head">
          <div>
            <h2>The graph</h2>
            <p className="muted">
              Find a path from <b className="tag-start">START</b> to <b className="tag-end">END</b>{" "}
              that visits every vertex exactly once, following the arrows.
            </p>
          </div>
        </header>
        <GraphDiagram setup={setup} />
        <div className="preset-row">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`chip-btn ${p.id === setup.preset ? "chip-btn-active" : ""}`}
              onClick={() => onPreset(p.id)}
            >
              {p.id === "random" && p.id === setup.preset ? "↻ Re-roll random" : p.name}
            </button>
          ))}
        </div>
        <p className="muted small">
          {preset.blurb} {graph.vertices.length} vertices, {edges.length} edges.
        </p>
      </section>

      <section className="card encode-card">
        <header className="card-head">
          <div>
            <h2>Encoding it in DNA</h2>
            <p className="muted">
              Every vertex gets a random 20-base strand. An edge u→v is the complement of the{" "}
              <i>second half of u</i> followed by the complement of the <i>first half of v</i>, so
              it can only bridge those two vertices, end to end.
            </p>
          </div>
        </header>

        {demo && (
          <div className="demo">
            <div className="demo-strand">
              <FragmentStrand fragment={demo} half={34} strand={12} labels />
            </div>
            <SequenceView fragment={demo} />
            <p className="muted small">
              Top row: vertex strands. Bottom row: edge strands, coloured by the two vertices they
              bridge. The white bristles are dangling half-strands, sticky ends still waiting for a
              partner.
            </p>
          </div>
        )}

        <div className="strand-tables">
          <div>
            <h3>Vertex strands</h3>
            <ul className="strand-list">
              {graph.vertices.map((v) => (
                <li key={v.id}>
                  <span className="swatch" style={{ background: vertexColor(v.id) }} />
                  <span className="strand-name">
                    v{v.id}
                    {v === graph.start && <em className="tag-start"> start</em>}
                    {v === graph.end && <em className="tag-end"> end</em>}
                  </span>
                  <code>
                    {v.strand.firstHalf}
                    <span className="half-sep">·</span>
                    {v.strand.secondHalf}
                  </code>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Edge strands</h3>
            <ul className="strand-list strand-list-scroll">
              {edges.map((e, i) => (
                <li key={i}>
                  <span
                    className="swatch swatch-split"
                    style={{
                      background: `linear-gradient(90deg, ${vertexColor(e.from.id)} 50%, ${vertexColor(e.to.id)} 50%)`,
                    }}
                  />
                  <span className="strand-name">
                    e{e.from.id}
                    {e.to.id}
                  </span>
                  <code>
                    {e.strand.firstHalf}
                    <span className="half-sep">·</span>
                    {e.strand.secondHalf}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card-actions">
          <button className="btn btn-primary" onClick={onNext}>
            Pour into the tube →
          </button>
        </div>
      </section>
    </div>
  );
}
