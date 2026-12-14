export type Stage = "graph" | "tube" | "filter" | "result";

export const STAGES: { id: Stage; label: string; hint: string }[] = [
  { id: "graph", label: "Graph", hint: "Encode vertices and edges as DNA" },
  { id: "tube", label: "Tube", hint: "Let strands collide and anneal" },
  { id: "filter", label: "Filter", hint: "PCR, gel, affinity purification" },
  { id: "result", label: "Result", hint: "Read the path out of the DNA" },
];
