import { Graph, Strand, Vertex, generateRandomSequence } from "../dna.ts";

// Graph presets for stage 1. Each one has a Hamiltonian path from vertex 0
// (start) to vertex n-1 (end). The path itself is never stored or used: the
// answer has to come out of the tube.
//
// No preset has edges into the start vertex or out of the end vertex. In the
// lab, PCR would trim a molecule down to the stretch between the primers, but
// `startAndEndVertexCorrect` checks the whole fragment, so a fragment that kept
// growing past start/end would be thrown away.

export type PresetId = "warmup" | "adleman" | "random";

export interface Point {
  x: number;
  y: number;
}

export interface GraphSetup {
  preset: PresetId;
  graph: Graph;
  // Diagram positions, indexed by vertex id, in a VIEW_W x VIEW_H box
  positions: Point[];
}

export const VIEW_W = 600;
export const VIEW_H = 340;

export const PRESETS: { id: PresetId; name: string; blurb: string }[] = [
  {
    id: "warmup",
    name: "Warm-up · 5 vertices",
    blurb: "Small and forgiving. Good for a first run.",
  },
  {
    id: "adleman",
    name: "Adleman-style · 7 vertices",
    blurb:
      "Seven vertices, as in Adleman's 1994 experiment, with traps: a shortcut, a loop and a skip.",
  },
  {
    id: "random",
    name: "Random · 6 vertices",
    blurb: "A fresh random graph with a hidden Hamiltonian path. Re-roll for another.",
  },
];

const VERTEX_STRAND_LENGTH = 20;

const build = (
  preset: PresetId,
  n: number,
  edges: [number, number][],
  positions: Point[],
): GraphSetup => {
  const vertices = Array.from(
    { length: n },
    (_, i) => new Vertex(i, new Strand(generateRandomSequence(VERTEX_STRAND_LENGTH))),
  );
  for (const [u, v] of edges) vertices[u].addEdge(vertices[v]);
  return { preset, graph: new Graph(vertices, vertices[0], vertices[n - 1]), positions };
};

const shuffle = <T>(items: T[]) => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const warmup = () =>
  build(
    "warmup",
    5,
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 2],
      [1, 3],
      [3, 1],
      [2, 4],
    ],
    [
      { x: 60, y: 170 },
      { x: 300, y: 285 },
      { x: 400, y: 60 },
      { x: 200, y: 60 },
      { x: 540, y: 170 },
    ],
  );

const adleman = () =>
  build(
    "adleman",
    7,
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [0, 2],
      [1, 3],
      [3, 2],
      [4, 6],
    ],
    [
      { x: 50, y: 170 },
      { x: 170, y: 290 },
      { x: 430, y: 60 },
      { x: 300, y: 235 },
      { x: 200, y: 70 },
      { x: 440, y: 280 },
      { x: 550, y: 170 },
    ],
  );

const random = () => {
  const n = 6;
  const end = n - 1;
  const order = [0, ...shuffle([1, 2, 3, 4]), end];
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  const add = (u: number, v: number) => {
    const key = `${u}>${v}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([u, v]);
  };
  for (let i = 0; i + 1 < order.length; i++) add(order[i], order[i + 1]);
  for (let u = 0; u < n; u++) {
    for (let v = 0; v < n; v++) {
      if (u === v || v === 0 || u === end) continue;
      if (Math.random() < 0.22) add(u, v);
    }
  }

  // Place the middle vertices in a separate random order, so the layout
  // doesn't give the path away
  const slots = shuffle([
    { x: 200, y: 60 },
    { x: 400, y: 60 },
    { x: 400, y: 285 },
    { x: 200, y: 285 },
  ]);
  const positions: Point[] = [{ x: 60, y: 170 }, ...slots, { x: 540, y: 170 }];
  return build("random", n, edges, positions);
};

export const buildSetup = (preset: PresetId): GraphSetup => {
  switch (preset) {
    case "warmup":
      return warmup();
    case "adleman":
      return adleman();
    case "random":
      return random();
  }
};
