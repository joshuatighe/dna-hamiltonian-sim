import { useId } from "react";
import type { Edge, Vertex } from "../dna.ts";
import { vertexColor } from "../sim/colors.ts";
import { VIEW_H, VIEW_W, type GraphSetup, type Point } from "../sim/graphs.ts";

const R = 21;

const toward = (a: Point, b: Point, dist: number): Point => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: a.x + (dx / len) * dist, y: a.y + (dy / len) * dist };
};

const edgePath = (e: Edge, { positions, preset }: GraphSetup) => {
  const p = positions[e.from.id];
  const q = positions[e.to.id];
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  const reciprocal = e.to.edges.some((x) => x.to === e.from);
  // Match Figure 1's parallel arrows on 1 ↔ 2 and 2 ↔ 3.
  if (reciprocal && preset === "adleman") {
    const offset = e.from.id === 1 || e.to.id === 1 ? 5 : -5;
    const s = toward(p, q, R + 6);
    const t = toward(q, p, R + 9);
    const ox = (-dy / len) * offset;
    const oy = (dx / len) * offset;
    return `M${s.x + ox},${s.y + oy} L${t.x + ox},${t.y + oy}`;
  }

  const bend = reciprocal ? 33 : 0;
  const c = { x: (p.x + q.x) / 2 + (-dy / len) * bend, y: (p.y + q.y) / 2 + (dx / len) * bend };
  const s = toward(p, c, R + 6);
  const t = toward(q, c, R + 9);
  return `M${s.x},${s.y} Q${c.x},${c.y} ${t.x},${t.y}`;
};

interface Props {
  setup: GraphSetup;
  highlight?: Vertex[] | null;
}

export function GraphDiagram({ setup, highlight }: Props) {
  const uid = useId().replace(/:/g, "");
  const { graph, positions } = setup;
  const edges = graph.getAllEdges();

  const hlIndex = new Map<Edge, number>();
  const order = new Map<Vertex, number>();
  if (highlight?.length) {
    highlight.forEach((v, i) => {
      if (!order.has(v)) order.set(v, i + 1);
      const next = highlight[i + 1];
      const edge = next && v.edges.find((e) => e.to === next);
      if (edge) hlIndex.set(edge, i);
    });
  }
  const dimmed = hlIndex.size > 0;

  return (
    <svg
      className="graph-diagram"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      role="img"
      aria-label={`Directed graph from vertex ${graph.start.id} to ${graph.end.id}`}
    >
      <defs>
        <marker
          id={`${uid}-arrow`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 z" fill={dimmed ? "#d5d4cf" : "#585953"} />
        </marker>
        <marker
          id={`${uid}-arrow-hl`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto"
        >
          <path d="M0,0 L10,5 L0,10 z" fill="var(--text)" />
        </marker>
      </defs>

      {edges.map((e, i) =>
        hlIndex.has(e) ? null : (
          <path
            key={i}
            d={edgePath(e, setup)}
            className={dimmed ? "edge edge-dim" : "edge"}
            markerEnd={`url(#${uid}-arrow)`}
          />
        ),
      )}

      {[...hlIndex].map(([e, i]) => (
        <path
          key={`hl-${i}`}
          d={edgePath(e, setup)}
          className="edge edge-hl"
          pathLength={1}
          style={{ animationDelay: `${i * 0.28}s` }}
          markerEnd={`url(#${uid}-arrow-hl)`}
        />
      ))}

      {graph.vertices.map((v) => {
        const { x, y } = positions[v.id];
        const isStart = v === graph.start;
        const isEnd = v === graph.end;
        const step = order.get(v);
        return (
          <g key={v.id} className={dimmed && !step ? "node node-dim" : "node"}>
            {(isStart || isEnd) && (
              <>
                <circle cx={x} cy={y} r={R + 5} className="terminal" stroke={vertexColor(v.id)} />
                <text x={x} y={y + R + 23} className="node-tag">
                  {isStart ? "START" : "END"}
                </text>
              </>
            )}
            <circle
              cx={x}
              cy={y}
              r={R}
              fill={`color-mix(in srgb, ${vertexColor(v.id)} 28%, white)`}
              stroke={vertexColor(v.id)}
              className="node-body"
            />
            <text x={x} y={y + 5} className="node-label">
              {v.id}
            </text>
            {step && (
              <g className="step-badge" style={{ animationDelay: `${(step - 1) * 0.28}s` }}>
                <circle cx={x + R - 2} cy={y - R + 2} r={9} />
                <text x={x + R - 2} y={y - R + 6}>
                  {step}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
