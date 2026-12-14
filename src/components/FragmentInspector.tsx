import { canJoin, fragmentToPath, Vertex, type Fragment, type Graph } from "../dna.ts";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { PathChips } from "./PathChips.tsx";

// What can stick to each end of a fragment, according to canJoin
const endPartners = (f: Fragment, graph: Graph, side: "left" | "right") => {
  const edges = graph.getAllEdges();
  const end = side === "left" ? f[0] : f[f.length - 1];
  if (end instanceof Vertex) {
    const fits = edges.filter((e) => (side === "left" ? canJoin([e], f) : canJoin(f, [e])));
    return fits.map((e) => `e${e.from.id}${e.to.id}`);
  }
  const fits = graph.vertices.filter((v) => (side === "left" ? canJoin([v], f) : canJoin(f, [v])));
  return fits.map((v) => `v${v.id}`);
};

function EndInfo({ f, graph, side }: { f: Fragment; graph: Graph; side: "left" | "right" }) {
  const end = side === "left" ? f[0] : f[f.length - 1];
  const name = end instanceof Vertex ? `v${end.id}` : `e${end.from.id}${end.to.id}`;
  const which = side === "left" ? "first" : "second";
  const partners = endPartners(f, graph, side);
  return (
    <li>
      <b>{side === "left" ? "Left" : "Right"} end:</b> {which} half of {name} (
      {end instanceof Vertex ? "top" : "bottom"} strand) dangles.{" "}
      {partners.length ? (
        <>
          Binds <code>{partners.join(", ")}</code>.
        </>
      ) : (
        <span className="capped">Nothing in this graph binds here: capped.</span>
      )}
    </li>
  );
}

interface Props {
  graph: Graph;
  fragment: Fragment | null;
}

export function FragmentInspector({ graph, fragment }: Props) {
  return (
    <section className="card inspector">
      <h3>Inspector</h3>
      {fragment ? (
        <>
          <div className="inspector-strand">
            <FragmentStrand fragment={fragment} half={14} strand={7} labels />
          </div>
          <div className="inspector-path">
            Path: <PathChips path={fragmentToPath(fragment)} size="sm" />
          </div>
          <ul className="inspector-ends">
            <EndInfo f={fragment} graph={graph} side="left" />
            <EndInfo f={fragment} graph={graph} side="right" />
          </ul>
        </>
      ) : (
        <p className="muted small">Point to a fragment to inspect its path and open ends.</p>
      )}
    </section>
  );
}
