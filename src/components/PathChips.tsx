import type { Vertex } from "../dna.ts";
import { vertexColor } from "../sim/colors.ts";

// A vertex path as coloured chips: (0) → (1) → (2)
export function PathChips({ path, size = "md" }: { path: Vertex[]; size?: "sm" | "md" | "lg" }) {
  if (!path.length) return <span className="muted">no vertices</span>;
  return (
    <span className={`path-chips path-chips-${size}`}>
      {path.map((v, i) => (
        <span key={i} className="path-chip-wrap">
          {i > 0 && <span className="path-arrow">→</span>}
          <span
            className="path-chip"
            style={{
              background: `color-mix(in srgb, ${vertexColor(v.id)} 32%, white)`,
              border: `1px solid ${vertexColor(v.id)}`,
            }}
          >
            {v.id}
          </span>
        </span>
      ))}
    </span>
  );
}
