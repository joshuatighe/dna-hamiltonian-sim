class Strand {
  code: string;

  constructor(code: string) {
    this.code = code;
  }

  getComplimentary() {
    let complimentary = "";

    for (const c of this.code) {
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
  }
}

const checkIfComplementary = (s1: Strand, s2: Strand) => s1.getComplimentary() == s2.code;

const s1 = new Strand("ATCG");
const s2 = new Strand("TAGC");

console.log(checkIfComplementary(s1, s2));
