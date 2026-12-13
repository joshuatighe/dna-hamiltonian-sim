class Strand {
  sequence: string; // whole strand "AGCT..."
  firstHalf: string; // first half of strand
  secondHalf: string; // second half of strand

  constructor(sequence: string) {
    this.sequence = sequence;
    this.firstHalf = this.sequence.slice(0, this.sequence.length / 2);
    this.secondHalf = this.sequence.slice(this.sequence.length / 2);
  }
}

const getComplimentary = (sequence: string) => {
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

const checkIfComplementary = (s1: Strand, s2: Strand) =>
  getComplimentary(s1.sequence) == s2.sequence;
const generateEdge = (s1: Strand, s2: Strand) => {
  const sequence = getComplimentary(s1.secondHalf) + getComplimentary(s2.firstHalf);

  return new Strand(sequence);
};

const s1 = new Strand("ATCG");
const s2 = new Strand("TAGC");

console.log(checkIfComplementary(s1, s2));
console.log(s1.firstHalf);
console.log(s2.secondHalf);

const s12 = generateEdge(s1, s2);
console.log(s12.sequence);
