// Colours for the visual layer. Each vertex gets its own hue; edge strands reuse
// the hues of the two vertices they bridge, darker, so the bottom row reads as
// "the complement of these two halves".

const VERTEX_PALETTE = [
  "#ff6b6b",
  "#ffa94d",
  "#ffd43b",
  "#69db7c",
  "#22b8cf",
  "#748ffc",
  "#da77f2",
  "#f783ac",
];

export const vertexColor = (id: number) => VERTEX_PALETTE[id % VERTEX_PALETTE.length];

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const shadeCache = new Map<number, string>();

// Darker shade of a vertex colour, for the halves of edge strands
export const edgeHalfColor = (id: number) => {
  let shade = shadeCache.get(id);
  if (!shade) {
    const [r, g, b] = hexToRgb(vertexColor(id));
    const k = 0.58;
    shade = `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
    shadeCache.set(id, shade);
  }
  return shade;
};

// One colour per filter stage (PCR, gel, affinity) and one for survivors
export const FILTER_COLORS = ["#f06595", "#fcc419", "#9775fa"];
export const SURVIVOR_COLOR = "#63e6be";
