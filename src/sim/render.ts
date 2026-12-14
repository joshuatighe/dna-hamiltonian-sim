import { Vertex, type Fragment } from "../dna.ts";
import { edgeHalfColor, vertexColor } from "./colors.ts";
import { HALF, STRAND_GAP, STRAND_H } from "./geometry.ts";
import { FLASH_LIFE, type TubeSim } from "./tube.ts";

const STICKY = "rgba(255, 255, 255, 0.8)";

// Unpaired bases on a dangling half-strand, drawn as small ticks that reach
// into the empty row opposite. These are the sticky ends that are still
// waiting for a partner.
const stickyTicks = (
  ctx: CanvasRenderingContext2D,
  x0: number,
  half: number,
  onTop: boolean,
  topY: number,
  botY: number,
  h: number,
  gap: number,
) => {
  const len = gap + h * 0.75;
  const w = Math.max(0.6, half * 0.12);
  for (const t of [0.25, 0.5, 0.75]) {
    const x = x0 + half * t - w / 2;
    if (onTop) ctx.fillRect(x, topY + h, w, len);
    else ctx.fillRect(x, botY - len, w, len);
  }
};

// Draw a fragment centred on the origin along +x: vertex strands on the top
// row, edge strands on the bottom row, offset by half a strand.
export const drawFragment = (
  ctx: CanvasRenderingContext2D,
  f: Fragment,
  half = HALF,
  h = STRAND_H,
  gap = STRAND_GAP,
) => {
  const n = f.length;
  const left = (-(n + 1) * half) / 2;
  const topY = -gap / 2 - h;
  const botY = gap / 2;

  for (let k = 0; k < n; k++) {
    const p = f[k];
    const x = left + k * half;
    if (p instanceof Vertex) {
      ctx.fillStyle = vertexColor(p.id);
      ctx.fillRect(x + 0.5, topY, 2 * half - 1, h);
    } else {
      ctx.fillStyle = edgeHalfColor(p.from.id);
      ctx.fillRect(x + 0.5, botY, half - 0.5, h);
      ctx.fillStyle = edgeHalfColor(p.to.id);
      ctx.fillRect(x + half, botY, half - 0.5, h);
    }
  }

  ctx.fillStyle = STICKY;
  stickyTicks(ctx, left, half, f[0] instanceof Vertex, topY, botY, h, gap);
  stickyTicks(ctx, left + n * half, half, f[n - 1] instanceof Vertex, topY, botY, h, gap);
};

export const drawTube = (
  ctx: CanvasRenderingContext2D,
  sim: Pick<TubeSim, "particles" | "flashes">,
  dpr: number,
  hoverId: number | null,
  peek: boolean,
) => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  const boxTop = -STRAND_GAP / 2 - STRAND_H;
  const boxH = 2 * STRAND_H + STRAND_GAP;

  for (const p of sim.particles) {
    const c = Math.cos(p.angle) * dpr;
    const s = Math.sin(p.angle) * dpr;
    ctx.setTransform(c, s, -s, c, p.x * dpr, p.y * dpr);
    if (peek && p.complete) {
      ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
      ctx.fillRect(-p.len / 2 - 4, boxTop - 4, p.len + 8, boxH + 8);
    }
    drawFragment(ctx, p.fragment);
    if (p.id === hoverId) {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1;
      ctx.strokeRect(-p.len / 2 - 2.5, boxTop - 2.5, p.len + 5, boxH + 5);
    }
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineWidth = 1.5;
  for (const f of sim.flashes) {
    const k = f.age / FLASH_LIFE;
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3 + 14 * k, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};
