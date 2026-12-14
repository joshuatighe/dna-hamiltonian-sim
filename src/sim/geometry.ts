import type { Fragment } from "../dna.ts";

// Size of a fragment in the tube, in CSS pixels.
//
// A fragment of n pieces is n + 1 half-strands long: every piece covers two
// half-strand slots and overlaps its neighbour by one.
//
//   top:     [ v0 ]      [ v1 ]
//   bottom:       [ e01 ]
//   slots:   0  1  2  3

export const HALF = 5; // width of one half-strand
export const STRAND_H = 3; // thickness of one strand
export const STRAND_GAP = 1.4; // gap between top and bottom strand

// Half the thickness of the double strand, used for collisions
export const RADIUS = STRAND_H + STRAND_GAP / 2;

export const fragmentLength = (f: Fragment, half = HALF) => (f.length + 1) * half;
