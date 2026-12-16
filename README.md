# dna-hamiltonian-sim

Live at [dna-hamiltonian-sim](https://dna-hamiltonian-sim.vercel.app/)

## To Host Locally:

1. Clone this repository: `git clone https://github.com/joshuatighe/dna-hamiltonian-sim`
2. `cd` to the directory, and install the required packages with `npm i`
3. Run the dev server with `npm run dev` and navigate to the link it gives you ([vite default](http://localhost:5173/))

## Use Instructions:

1. Pick your directed graph: warm-up (a simple 5 vertex graph), Adleman (Adleman's graph from fig. 1 of his paper), or random (which can be re-randomized)
2. Press the "pour into the tube" button
3. Adjust your settings: pause, speed (1/4x-8x), copies (how many vertex/edge strands you want in the tube), and balanced mix/equal copies (balanced mix gives more strands to vertices with a higher number of incoming and outgoing edges to speed things up), or refill the tube to start again
4. Once happy with your mix of fragments in the tube, press the "stop and filter button"
5. Walk through a simulation Adleman's filtering steps, one-by-one
6. Press "see result" for a final summary page
