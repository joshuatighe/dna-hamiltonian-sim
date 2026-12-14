import type { ReactNode } from "react";
import { Vertex, type Fragment } from "../dna.ts";
import { vertexColor } from "../sim/colors.ts";

// The bases of a fragment, aligned as a double strand:
//
//   v0                  v1
//   AGCTTAGC...         CCGATT...
//             ||||||||||
//             TCGAAT...
//             e01
//
// Uses each piece's own strand sequence from dna.ts. The bond row marks
// positions where both strands are present.
export function SequenceView({ fragment }: { fragment: Fragment }) {
  const h = fragment[0].strand.sequence.length / 2;
  const n = fragment.length;
  const total = (n + 1) * h;

  const topHas = Array.from({ length: total }, () => false);
  const botHas = Array.from({ length: total }, () => false);
  const top: ReactNode[] = [];
  const bottom: ReactNode[] = [];
  const topLabels = Array.from({ length: total }, () => " ");
  const botLabels = Array.from({ length: total }, () => " ");
  let topCursor = 0;
  let botCursor = 0;

  const place = (row: string[], at: number, text: string) => {
    for (let i = 0; i < text.length && at + i < row.length; i++) row[at + i] = text[i];
  };

  fragment.forEach((p, k) => {
    const start = k * h;
    for (let j = start; j < start + 2 * h; j++) (p instanceof Vertex ? topHas : botHas)[j] = true;

    if (p instanceof Vertex) {
      if (start > topCursor) top.push(" ".repeat(start - topCursor));
      top.push(
        <span key={k} style={{ color: vertexColor(p.id) }}>
          {p.strand.sequence}
        </span>,
      );
      topCursor = start + 2 * h;
      place(topLabels, start, `v${p.id}`);
    } else {
      if (start > botCursor) bottom.push(" ".repeat(start - botCursor));
      bottom.push(
        <span key={`${k}a`} style={{ color: vertexColor(p.from.id) }} className="seq-edge">
          {p.strand.firstHalf}
        </span>,
        <span key={`${k}b`} style={{ color: vertexColor(p.to.id) }} className="seq-edge">
          {p.strand.secondHalf}
        </span>,
      );
      botCursor = start + 2 * h;
      place(botLabels, start, `e${p.from.id}${p.to.id}`);
    }
  });

  const bonds = topHas.map((t, j) => (t && botHas[j] ? "|" : " ")).join("");

  return (
    <div className="seq-view">
      <pre className="seq-heads">
        {"\n"}top{"\n\n"}bottom{"\n"}
      </pre>
      <pre className="seq-pre">
        <span className="seq-label">{topLabels.join("")}</span>
        {"\n"}
        {top}
        {"\n"}
        <span className="seq-bonds">{bonds}</span>
        {"\n"}
        {bottom}
        {"\n"}
        <span className="seq-label">{botLabels.join("")}</span>
      </pre>
    </div>
  );
}
