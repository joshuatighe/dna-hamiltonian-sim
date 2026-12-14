interface Props {
  // Vertex count of every fragment going into the gel
  lengths: number[];
  // Vertex count of a Hamiltonian path
  target: number;
  basesPerVertex: number;
}

// An agarose gel lane. After PCR, each molecule spans first to last vertex,
// so its length is vertices × 20 bp. Shorter molecules run further. The band
// at target × 20 bp is the one that gets cut out.
export function GelView({ lengths, target, basesPerVertex }: Props) {
  const counts = new Map<number, number>();
  for (const l of lengths) counts.set(l, (counts.get(l) ?? 0) + 1);
  const maxLen = Math.max(target + 2, ...lengths);
  const maxCount = Math.max(1, ...counts.values());

  const W = 250;
  const H = 280;
  const top = 34;
  const bottom = H - 14;
  const logMax = Math.log(maxLen + 0.5);
  const logMin = Math.log(0.8);
  const y = (len: number) => top + ((bottom - top) * (logMax - Math.log(len))) / (logMax - logMin);

  const ladder: number[] = [];
  const step = maxLen > 12 ? 2 : 1;
  for (let l = 1; l <= maxLen; l += step) ladder.push(l);

  return (
    <svg className="gel" viewBox={`0 0 ${W} ${H}`}>
      <rect x={58} y={14} width={150} height={H - 22} rx={6} className="gel-slab" />
      <text x={86} y={10} className="gel-head">
        ladder
      </text>
      <text x={156} y={10} className="gel-head">
        sample
      </text>
      <rect x={70} y={20} width={34} height={6} className="gel-well" />
      <rect x={136} y={20} width={44} height={6} className="gel-well" />
      <text x={226} y={top - 8} className="gel-pole">
        −
      </text>
      <text x={226} y={bottom} className="gel-pole">
        +
      </text>

      {ladder.map((l) => (
        <g key={l}>
          <rect x={72} y={y(l) - 1} width={30} height={2} className="gel-ladder" />
          <text x={52} y={y(l) + 3} className="gel-tick">
            {l * basesPerVertex}
          </text>
        </g>
      ))}

      {[...counts].map(([len, c]) => (
        <rect
          key={len}
          x={138}
          y={y(len) - 2.5}
          width={40}
          height={5}
          rx={2}
          className="gel-band"
          style={{ opacity: 0.18 + 0.82 * Math.sqrt(c / maxCount) }}
        />
      ))}

      <rect x={131} y={y(target) - 8} width={54} height={16} rx={3} className="gel-cut" />
      <text x={190} y={y(target) + 4} className="gel-cut-label">
        ✂ {target * basesPerVertex} bp
      </text>
    </svg>
  );
}
