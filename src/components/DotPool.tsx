import { useEffect, useRef } from "react";
import { FILTER_COLORS, SURVIVOR_COLOR } from "../sim/colors.ts";

interface Props {
  // For each fragment, the stage that removed it (0, 1, 2), or 3 if it survived
  removedAt: Int8Array;
  // Display order (a shuffle of indices), so the pool looks mixed
  order: number[];
  // How many filter stages have been run so far (0-3)
  revealed: number;
}

const ANIM_MS = 900;
const TARGET_H = 190;

// The whole pool as one dot per fragment. When a filter runs, the fragments
// it removes flash in that filter's colour, then fade.
export function DotPool({ removedAt, order, revealed }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const n = order.length;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const width = wrap.clientWidth || 600;
      const dpr = window.devicePixelRatio || 1;
      const cell = Math.max(5, Math.min(16, Math.sqrt((width * TARGET_H) / Math.max(1, n))));
      const cols = Math.max(1, Math.floor(width / cell));
      const rows = Math.ceil(n / cols);
      const height = Math.max(cell, rows * cell);
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.height = `${height}px`;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const t = Math.min(1, (now - start) / ANIM_MS);
      const current = revealed - 1;
      const r = cell * 0.36;

      for (let k = 0; k < n; k++) {
        const i = order[k];
        const s = removedAt[i];
        const x = (k % cols) * cell + cell / 2;
        const y = Math.floor(k / cols) * cell + cell / 2;
        let color = "#93958c";
        let alpha = 0.85;
        let radius = r;
        if (s < current) {
          color = FILTER_COLORS[s];
          alpha = 0.16;
          radius = r * 0.55;
        } else if (s === current) {
          color = FILTER_COLORS[s];
          // Flash in full colour, then shrink and fade
          const fade = Math.max(0, (t - 0.35) / 0.65);
          alpha = 1 - fade * 0.84;
          radius = r * (1.25 - fade * 0.7);
        } else if (revealed === 3 && s === 3) {
          color = SURVIVOR_COLOR;
          alpha = 1;
          radius = r * (1.1 + 0.25 * Math.sin(now / 250));
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Keep animating while the flash runs, and forever once survivors pulse
      if (t < 1 || revealed === 3) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [removedAt, order, revealed]);

  return (
    <div className="dot-pool" ref={wrapRef}>
      <canvas ref={canvasRef} />
    </div>
  );
}
