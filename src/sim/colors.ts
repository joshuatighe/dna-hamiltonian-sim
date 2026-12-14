// Colours for the visual layer. Each vertex gets its own hue; edge strands reuse
// the hues of the two vertices they bridge, darker, so the bottom row reads as
// "the complement of these two halves".

const VERTEX_PALETTE = [
  "#df593b",
  "#da9021",
  "#388d7e",
  "#577fd0",
  "#9469bd",
  "#cb648a",
  "#77943d",
  "#54818e",
];

export const vertexColor = (id: number) => VERTEX_PALETTE[id % VERTEX_PALETTE.length];

// Darker ink keeps sequence letters legible on paper.
export const vertexInk = (id: number) => `color-mix(in srgb, ${vertexColor(id)} 72%, black)`;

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
    const k = 0.78;
    shade = `rgb(${Math.round(r * k)}, ${Math.round(g * k)}, ${Math.round(b * k)})`;
    shadeCache.set(id, shade);
  }
  return shade;
};

// One colour per filter stage (PCR, gel, affinity) and one for survivors
export const FILTER_COLORS = ["#bd5138", "#a47018", "#72589c"];
export const SURVIVOR_COLOR = "#147264";
