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

## AI

I first developed `dna.ts`, the core logic file for DNA/graph classes, types, and functions. I wrote classes and functions that I thought would be essential for the simulation aspect of this project. The code from this file is detailed in my presenttation. Then, working with AI tools collaboratively (namely Claude Code and Codex), I developed the UI. Before doing this, I set a hard constraint: the AI tool to make use of `dna.ts` but not modify it in any way before telling me first. This way, I could maintain control of the core logic of the project without AI re-writing what I had already developed. You can see the classes, types, and functions from `dna.ts` being imported across the various `.tsx` and `.ts` files across the project.

Aspects of the UI, such as the physics simulation in the tube, would not have been possible for this project without the help of AI, it would have been simply too large in scope and would have taken too long for me to develop to get it done. The AI tools I used were generally very accurate with their development. The largest issues I encountered were visual bugs relating to the projects CSS which did take some back-and-forth. I was also orignally unhappy with the "look" of the website, so I switched to a different tool to revamp it (Claude Code to Codex), which proved effective.

In the past I have been hesistant with the use of AI for developing web-applications, but through this project I was able to come out with something I was far happier with than if I had not been able to use them.
