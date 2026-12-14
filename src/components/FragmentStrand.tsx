import { Vertex, type Fragment } from "../dna.ts";
import { edgeHalfColor, vertexColor } from "../sim/colors.ts";

interface Props {
  fragment: Fragment;
  half?: number;
  strand?: number;
  labels?: boolean;
}

// A fragment as a small double strand in SVG: the same picture as in the
// tube, but larger, with base-pair rungs where the strands overlap and
// bristles on the dangling sticky ends.
export function FragmentStrand({ fragment, half = 9, strand = 6, labels = false }: Props) {
  const n = fragment.length;
  const gap = Math.max(3, strand * 0.7);
  const pad = 2;
  const labelH = labels ? 13 : 0;
  const topY = pad + labelH;
  const botY = topY + strand + gap;
  const width = (n + 1) * half + pad * 2;
  const height = botY + strand + pad + (labels ? 13 : 0);
  const slotX = (j: number) => pad + j * half;

  const rungs: number[] = [];
  for (let j = 1; j < n; j++) rungs.push(j);

  const bristles = (j: number, onTop: boolean) =>
    [0.25, 0.5, 0.75].map((t) => {
      const x = slotX(j) + half * t;
      return onTop ? (
        <line key={`${j}-${t}`} x1={x} x2={x} y1={topY + strand} y2={botY - 0.5} />
      ) : (
        <line key={`${j}-${t}`} x1={x} x2={x} y1={botY} y2={topY + strand + 0.5} />
      );
    });

  return (
    <svg
      className="fragment-strand"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      <g className="rungs">
        {rungs.map((j) =>
          [0.2, 0.5, 0.8].map((t) => (
            <line
              key={`${j}-${t}`}
              x1={slotX(j) + half * t}
              x2={slotX(j) + half * t}
              y1={topY + strand}
              y2={botY}
            />
          )),
        )}
      </g>
      <g className="bristles">
        {bristles(0, fragment[0] instanceof Vertex)}
        {bristles(n, fragment[n - 1] instanceof Vertex)}
      </g>
      {fragment.map((p, k) => {
        const x = slotX(k);
        if (p instanceof Vertex) {
          return (
            <g key={k}>
              <rect
                x={x + 0.5}
                y={topY}
                width={2 * half - 1}
                height={strand}
                rx={Math.min(2, strand / 3)}
                fill={vertexColor(p.id)}
              />
              {labels && (
                <text x={x + half} y={topY - 3} className="strand-label">
                  v{p.id}
                </text>
              )}
            </g>
          );
        }
        return (
          <g key={k}>
            <rect
              x={x + 0.5}
              y={botY}
              width={half - 0.5}
              height={strand}
              rx={Math.min(2, strand / 3)}
              fill={edgeHalfColor(p.from.id)}
            />
            <rect
              x={x + half}
              y={botY}
              width={half - 0.5}
              height={strand}
              rx={Math.min(2, strand / 3)}
              fill={edgeHalfColor(p.to.id)}
            />
            {labels && (
              <text x={x + half} y={botY + strand + 11} className="strand-label strand-label-edge">
                e{p.from.id}
                {p.to.id}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
