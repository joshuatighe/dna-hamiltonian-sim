export class Strand {
  sequence: string; // whole strand "AGCT..."
  firstHalf: string; // first half of strand
  secondHalf: string; // second half of strand

  constructor(sequence: string) {
    this.sequence = sequence;
    this.firstHalf = this.sequence.slice(0, this.sequence.length / 2);
    this.secondHalf = this.sequence.slice(this.sequence.length / 2);
  }
}

// Get the complimentary sequence of a sequence ("ATCG" -> "TAGC")
export const getComplimentary = (sequence: string) => {
  let complimentary = "";

  for (const c of sequence) {
    switch (c) {
      case "A":
        complimentary += "T";
        break;
      case "T":
        complimentary += "A";
        break;
      case "C":
        complimentary += "G";
        break;
      case "G":
        complimentary += "C";
        break;
    }
  }

  return complimentary;
};

// Generate a random sequence with a specified length
export const generateRandomSequence = (length: number) => {
  let sequence = "";

  for (let i = 0; i < length; i++) {
    const n = Math.floor(Math.random() * 4);
    switch (n) {
      case 0:
        sequence += "A";
        break;
      case 1:
        sequence += "T";
        break;
      case 2:
        sequence += "C";
        break;
      case 3:
        sequence += "G";
        break;
    }
  }

  return sequence;
};

// Check if two strands are complimentary ("ATCG", "TAGC" -> true)
export const checkIfComplementary = (s1: Strand, s2: Strand) =>
  getComplimentary(s1.sequence) == s2.sequence;

// Generates an edge strand ("ATCG", "TAGC" -> "GCAT")
export const generateEdge = (s1: Strand, s2: Strand) => {
  const sequence = getComplimentary(s1.secondHalf) + getComplimentary(s2.firstHalf);

  return new Strand(sequence);
};

export type Edge = { to: Vertex; strand: Strand };

export class Vertex {
  id: number;
  strand: Strand;
  edges: Edge[] = [];

  constructor(id: number, strand: Strand) {
    this.id = id;
    this.strand = strand;
  }

  addEdge(to: Vertex) {
    this.edges.push({ to, strand: generateEdge(this.strand, to.strand) });
  }
}

export class Graph {
  vertices: Vertex[];
  start: Vertex;
  end: Vertex;

  constructor(vertices: Vertex[], start: Vertex, end: Vertex) {
    this.vertices = vertices;
    this.start = start;
    this.end = end;
  }
}

// Hamiltonian path checker functions
export const startAndEndVertexCorrect = (path: Vertex[], graph: Graph) =>
  path[0] == graph.start && path.at(-1) == graph.end;

export const hasCorrectLength = (path: Vertex[], graph: Graph) =>
  path.length == graph.vertices.length;

export const visitsEveryVertex = (path: Vertex[], graph: Graph) => {
  for (const vertex of graph.vertices) {
    if (!path.includes(vertex)) return false;
  }

  return true;
};

export const isHamiltonianPath = (path: Vertex[], graph: Graph) =>
  startAndEndVertexCorrect(path, graph) &&
  hasCorrectLength(path, graph) &&
  visitsEveryVertex(path, graph);
