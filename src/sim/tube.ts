import {
  canJoin,
  fragmentToPath,
  isHamiltonianPath,
  join,
  Vertex,
  type Fragment,
  type Graph,
} from "../dna.ts";
import { vertexColor } from "./colors.ts";
import { HALF, RADIUS, fragmentLength } from "./geometry.ts";

// The test tube: fragments drift by Brownian motion. When two touch, the
// joining rules in dna.ts decide whether they anneal into one fragment.
//
// Each particle has a fragment, and fragments are never mutated: a join
// replaces two particles with a new one that holds `join(a, b)`. Particle
// positions are mutated every frame, because that state never touches React.

export interface Particle {
  id: number;
  fragment: Fragment;
  // Is the fragment already a Hamiltonian path? Used only by the "peek" glow.
  complete: boolean;
  x: number;
  y: number;
  angle: number;
  vx: number;
  vy: number;
  va: number;
  len: number;
}

export interface TubeSnapshot {
  width: number;
  height: number;
  particles: Particle[];
}

export interface Flash {
  x: number;
  y: number;
  age: number;
  color: string;
}

export interface TubeStats {
  fragments: number;
  joins: number;
  ticks: number;
  longest: number; // most vertices in one fragment
  complete: number; // fragments that are already Hamiltonian paths
  histogram: number[]; // fragments by vertex count; the last bucket is "more than n"
  recentJoins: number; // joins in the last RATE_WINDOW ticks
}

export interface StrandCounts {
  vertex: Map<Vertex, number>;
  edge: number;
  total: number;
}

// How many copies of each strand go in the tube.
//
// Equal copies: every vertex and edge strand gets `copies`.
// Balanced: vertex v gets copies × max(in-degree, out-degree), so each vertex
// half has about as many edge halves to pair with as there are vertex halves.
// With equal copies, edges outnumber vertices and most chains end in a
// dangling edge whose vertex has run out.
export const strandCounts = (graph: Graph, copies: number, balanced: boolean): StrandCounts => {
  const edges = graph.getAllEdges();
  const inDegree = new Map<Vertex, number>();
  for (const e of edges) inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);

  const vertex = new Map<Vertex, number>();
  let total = edges.length * copies;
  for (const v of graph.vertices) {
    const factor = balanced ? Math.max(1, inDegree.get(v) ?? 0, v.edges.length) : 1;
    vertex.set(v, copies * factor);
    total += copies * factor;
  }
  return { vertex, edge: copies, total };
};

export const FLASH_LIFE = 36;
export const RATE_WINDOW = 180;

const NOISE = 0.2;
const DAMP = 0.92;
const ANG_NOISE = 0.025;
const ANG_DAMP = 0.9;
const WALL = 6;
const CELL = 16;
const TOUCH = 2 * RADIUS + 0.6;

// Roughly normal with variance 1: sum of four uniforms, rescaled
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * 1.7320508;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

const clampInt = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

// Squared distance between segments p1-q1 and p2-q2 (Ericson, Real-Time Collision Detection)
const segSegDist2 = (
  p1x: number,
  p1y: number,
  q1x: number,
  q1y: number,
  p2x: number,
  p2y: number,
  q2x: number,
  q2y: number,
) => {
  const d1x = q1x - p1x;
  const d1y = q1y - p1y;
  const d2x = q2x - p2x;
  const d2y = q2y - p2y;
  const rx = p1x - p2x;
  const ry = p1y - p2y;
  const a = d1x * d1x + d1y * d1y;
  const e = d2x * d2x + d2y * d2y;
  const f = d2x * rx + d2y * ry;
  const EPS = 1e-9;
  let s: number;
  let t: number;
  if (a <= EPS && e <= EPS) return rx * rx + ry * ry;
  if (a <= EPS) {
    s = 0;
    t = clamp01(f / e);
  } else {
    const c = d1x * rx + d1y * ry;
    if (e <= EPS) {
      t = 0;
      s = clamp01(-c / a);
    } else {
      const b = d1x * d2x + d1y * d2y;
      const denom = a * e - b * b;
      s = denom !== 0 ? clamp01((b * f - c * e) / denom) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clamp01(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clamp01((b - c) / a);
      }
    }
  }
  const dx = p1x + d1x * s - (p2x + d2x * t);
  const dy = p1y + d1y * s - (p2y + d2y * t);
  return dx * dx + dy * dy;
};

// The particle under a point, if any
export function hitTest(particles: Particle[], x: number, y: number): Particle | null {
  let best: Particle | null = null;
  let bestD = (RADIUS + 3) ** 2;
  for (const p of particles) {
    const h = Math.max(0, p.len / 2 - RADIUS);
    const c = Math.cos(p.angle) * h;
    const s = Math.sin(p.angle) * h;
    const d = segSegDist2(p.x - c, p.y - s, p.x + c, p.y + s, x, y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export class TubeSim {
  graph: Graph;
  particles: Particle[] = [];
  flashes: Flash[] = [];
  width: number;
  height: number;
  joins = 0;
  ticks = 0;

  private nextId = 0;
  private history: { ticks: number; joins: number }[] = [];

  // Spatial grid, reused between steps
  private cols = 0;
  private rows = 0;
  private cells: number[][] = [];
  private cellMark = new Int32Array(0);
  private usedCells: number[] = [];
  private particleCells: number[][] = [];
  private seen = new Int32Array(0);

  constructor(graph: Graph, counts: StrandCounts, width: number, height: number) {
    this.graph = graph;
    this.width = width;
    this.height = height;

    // Copies of a vertex are the same Vertex object, and copies of an edge are
    // the same Edge object: the filters compare by reference.
    for (const [v, n] of counts.vertex) {
      for (let i = 0; i < n; i++) this.spawnRandom([v]);
    }
    for (const e of graph.getAllEdges()) {
      for (let i = 0; i < counts.edge; i++) this.spawnRandom([e]);
    }
  }

  snapshot(): TubeSnapshot {
    // Copy the moving particles but retain the fragments and their vertex identities.
    return {
      width: this.width,
      height: this.height,
      particles: this.particles.map((p) => ({ ...p })),
    };
  }

  resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    for (const p of this.particles) this.confine(p);
  }

  step(dt: number) {
    const sq = Math.sqrt(dt);
    const damp = DAMP ** dt;
    const angDamp = ANG_DAMP ** dt;

    for (const p of this.particles) {
      // Longer fragments are heavier: they diffuse and turn more slowly
      const m = p.fragment.length;
      const mobility = 1 / Math.sqrt(m);
      p.vx = p.vx * damp + gauss() * NOISE * sq * mobility;
      p.vy = p.vy * damp + gauss() * NOISE * sq * mobility;
      p.va = p.va * angDamp + (gauss() * ANG_NOISE * sq) / m;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle += p.va * dt;
      this.confine(p);
    }

    this.collide();

    if (this.flashes.length) {
      for (const f of this.flashes) f.age += dt;
      this.flashes = this.flashes.filter((f) => f.age < FLASH_LIFE);
    }
    this.ticks += dt;
  }

  stats(): TubeStats {
    const V = this.graph.vertices.length;
    const histogram: number[] = Array.from({ length: V + 2 }, () => 0);
    let longest = 0;
    let complete = 0;
    for (const p of this.particles) {
      const n = fragmentToPath(p.fragment).length;
      histogram[Math.min(n, V + 1)]++;
      if (n > longest) longest = n;
      if (p.complete) complete++;
    }

    this.history.push({ ticks: this.ticks, joins: this.joins });
    this.history = this.history.filter((h) => h.ticks >= this.ticks - RATE_WINDOW * 2);
    const since = this.history.find((h) => h.ticks >= this.ticks - RATE_WINDOW) ?? {
      joins: this.joins,
    };

    return {
      fragments: this.particles.length,
      joins: this.joins,
      ticks: this.ticks,
      longest,
      complete,
      histogram,
      recentJoins: this.joins - since.joins,
    };
  }

  private make(
    fragment: Fragment,
    x: number,
    y: number,
    angle: number,
    vx: number,
    vy: number,
    va: number,
  ): Particle {
    return {
      id: this.nextId++,
      fragment,
      complete: isHamiltonianPath(fragmentToPath(fragment), this.graph),
      x,
      y,
      angle,
      vx,
      vy,
      va,
      len: fragmentLength(fragment),
    };
  }

  private spawnRandom(fragment: Fragment) {
    const margin = WALL + 12;
    const x = margin + Math.random() * Math.max(1, this.width - 2 * margin);
    const y = margin + Math.random() * Math.max(1, this.height - 2 * margin);
    this.particles.push(this.make(fragment, x, y, Math.random() * Math.PI * 2, 0, 0, 0));
  }

  // Keep a particle inside the tube walls
  private confine(p: Particle) {
    const hx = (Math.abs(Math.cos(p.angle)) * p.len) / 2 + RADIUS;
    const hy = (Math.abs(Math.sin(p.angle)) * p.len) / 2 + RADIUS;
    const W = this.width;
    const H = this.height;

    if (2 * hx >= W - 2 * WALL) {
      p.x = W / 2;
      p.vx *= 0.5;
    } else if (p.x - hx < WALL) {
      p.x = WALL + hx;
      p.vx = Math.abs(p.vx);
    } else if (p.x + hx > W - WALL) {
      p.x = W - WALL - hx;
      p.vx = -Math.abs(p.vx);
    }

    if (2 * hy >= H - 2 * WALL) {
      // Too tall to fit: centre it and turn it toward horizontal
      p.y = H / 2;
      p.vy *= 0.5;
      p.va -= Math.sin(2 * p.angle) * 0.01;
    } else if (p.y - hy < WALL) {
      p.y = WALL + hy;
      p.vy = Math.abs(p.vy);
    } else if (p.y + hy > H - WALL) {
      p.y = H - WALL - hy;
      p.vy = -Math.abs(p.vy);
    }
  }

  // Find touching pairs with a uniform grid, then ask dna.ts whether they join.
  // Each particle is treated as a capsule: a segment along its axis, thickened by RADIUS.
  private collide() {
    const ps = this.particles;
    const n = ps.length;
    const cols = Math.max(1, Math.ceil(this.width / CELL));
    const rows = Math.max(1, Math.ceil(this.height / CELL));

    if (cols !== this.cols || rows !== this.rows) {
      this.cols = cols;
      this.rows = rows;
      this.cells = Array.from({ length: cols * rows }, () => []);
      this.cellMark = new Int32Array(cols * rows);
      this.usedCells = [];
    }
    for (const c of this.usedCells) this.cells[c].length = 0;
    this.usedCells.length = 0;
    this.cellMark.fill(-1);
    if (this.seen.length < n) this.seen = new Int32Array(n * 2);
    this.seen.fill(-1, 0, n);
    while (this.particleCells.length < n) this.particleCells.push([]);

    // Insert each capsule into every cell it (plus half the touch distance) covers.
    // Long fragments are sampled along their axis.
    const seg = new Float64Array(n * 4);
    const pad = TOUCH / 2 + CELL / 4;
    for (let i = 0; i < n; i++) {
      const p = ps[i];
      const h = Math.max(0, p.len / 2 - RADIUS);
      const c = Math.cos(p.angle) * h;
      const s = Math.sin(p.angle) * h;
      const x1 = p.x - c;
      const y1 = p.y - s;
      const x2 = p.x + c;
      const y2 = p.y + s;
      seg[i * 4] = x1;
      seg[i * 4 + 1] = y1;
      seg[i * 4 + 2] = x2;
      seg[i * 4 + 3] = y2;

      const mine = this.particleCells[i];
      mine.length = 0;
      const samples = Math.max(1, Math.ceil((2 * h) / (CELL / 2)));
      for (let k = 0; k <= samples; k++) {
        const t = k / samples;
        const px = x1 + (x2 - x1) * t;
        const py = y1 + (y2 - y1) * t;
        const cx0 = clampInt(Math.floor((px - pad) / CELL), 0, cols - 1);
        const cx1 = clampInt(Math.floor((px + pad) / CELL), 0, cols - 1);
        const cy0 = clampInt(Math.floor((py - pad) / CELL), 0, rows - 1);
        const cy1 = clampInt(Math.floor((py + pad) / CELL), 0, rows - 1);
        for (let cy = cy0; cy <= cy1; cy++) {
          for (let cx = cx0; cx <= cx1; cx++) {
            const ci = cy * cols + cx;
            if (this.cellMark[ci] === i) continue;
            this.cellMark[ci] = i;
            if (this.cells[ci].length === 0) this.usedCells.push(ci);
            this.cells[ci].push(i);
            mine.push(ci);
          }
        }
      }
    }

    // A particle joins at most once per step
    const dead = new Uint8Array(n);
    const born: Particle[] = [];
    const touch2 = TOUCH * TOUCH;
    for (let i = 0; i < n; i++) {
      if (dead[i]) continue;
      search: for (const ci of this.particleCells[i]) {
        for (const j of this.cells[ci]) {
          if (j <= i || dead[j] || this.seen[j] === i) continue;
          this.seen[j] = i;
          const d = segSegDist2(
            seg[i * 4],
            seg[i * 4 + 1],
            seg[i * 4 + 2],
            seg[i * 4 + 3],
            seg[j * 4],
            seg[j * 4 + 1],
            seg[j * 4 + 2],
            seg[j * 4 + 3],
          );
          if (d > touch2) continue;
          const merged = this.tryJoin(ps[i], ps[j]);
          if (merged) {
            dead[i] = 1;
            dead[j] = 1;
            born.push(merged);
            break search;
          }
        }
      }
    }

    if (born.length) {
      this.particles = ps.filter((_, k) => !dead[k]);
      this.particles.push(...born);
    }
  }

  // Ask dna.ts whether either order joins. If one does, build the new particle,
  // keeping the longer fragment where it was so the shorter one snaps on.
  private tryJoin(a: Particle, b: Particle): Particle | null {
    let first: Particle;
    let second: Particle;
    if (canJoin(a.fragment, b.fragment)) {
      first = a;
      second = b;
    } else if (canJoin(b.fragment, a.fragment)) {
      first = b;
      second = a;
    } else {
      return null;
    }

    const fragment = join(first.fragment, second.fragment);
    const anchor = first.fragment.length >= second.fragment.length ? first : second;
    const dx = Math.cos(anchor.angle);
    const dy = Math.sin(anchor.angle);

    // Left end (slot 0) of the joined fragment, along the anchor's axis
    let lx = anchor.x - (dx * anchor.len) / 2;
    let ly = anchor.y - (dy * anchor.len) / 2;
    if (anchor === second) {
      lx -= dx * first.fragment.length * HALF;
      ly -= dy * first.fragment.length * HALF;
    }

    const len = fragmentLength(fragment);
    const ma = a.fragment.length;
    const mb = b.fragment.length;
    const m = ma + mb;
    const merged = this.make(
      fragment,
      lx + (dx * len) / 2,
      ly + (dy * len) / 2,
      anchor.angle,
      (a.vx * ma + b.vx * mb) / m,
      (a.vy * ma + b.vy * mb) / m,
      (anchor.va * anchor.fragment.length) / m,
    );

    // Flash where the two overlap; colour it by the vertex at the junction
    const junction = first.fragment.at(-1)!;
    const vertex = junction instanceof Vertex ? junction : junction.to;
    const at = (first.fragment.length + 0.5) * HALF;
    this.flashes.push({ x: lx + dx * at, y: ly + dy * at, age: 0, color: vertexColor(vertex.id) });
    this.joins++;
    return merged;
  }
}
