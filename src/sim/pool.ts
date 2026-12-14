import { fragmentToPath, type Fragment, type Vertex } from "../dna.ts";

// Group fragments by the vertex path they spell, for display. Two fragments
// with the same path can differ only in dangling edges at their ends.

export interface PathGroup {
  key: string;
  path: Vertex[];
  fragments: Fragment[];
  representative: Fragment; // the shortest fragment in the group
}

export const pathLabel = (path: Vertex[]) =>
  path.length ? path.map((v) => v.id).join(" → ") : "no vertex (lone edge)";

export const groupByPath = (fragments: Fragment[]): PathGroup[] => {
  const groups = new Map<string, PathGroup>();
  for (const f of fragments) {
    const path = fragmentToPath(f);
    const key = path.map((v) => v.id).join(">");
    const group = groups.get(key);
    if (group) {
      group.fragments.push(f);
      if (f.length < group.representative.length) group.representative = f;
    } else {
      groups.set(key, { key, path, fragments: [f], representative: f });
    }
  }
  return [...groups.values()].sort((a, b) => b.fragments.length - a.fragments.length);
};
