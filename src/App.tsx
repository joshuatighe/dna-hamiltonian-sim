import { useRef, useState } from "react";
import "./App.css";
import { Icon } from "./components/Icon.tsx";
import { FilterStage } from "./components/FilterStage.tsx";
import { GraphStage } from "./components/GraphStage.tsx";
import { ResultStage } from "./components/ResultStage.tsx";
import { Stepper } from "./components/Stepper.tsx";
import { TubeStage } from "./components/TubeStage.tsx";
import type { Fragment } from "./dna.ts";
import { buildSetup, type GraphSetup, type PresetId } from "./sim/graphs.ts";
import type { TubeSnapshot } from "./sim/tube.ts";
import type { Stage } from "./stages.ts";

function App() {
  const notes = useRef<HTMLDialogElement>(null);
  const [setup, setSetup] = useState<GraphSetup>(() => buildSetup("adleman"));
  const [stage, setStage] = useState<Stage>("graph");
  const [copies, setCopies] = useState(100);
  const [balanced, setBalanced] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [snapshot, setSnapshot] = useState<TubeSnapshot | null>(null);
  const [survivors, setSurvivors] = useState<Fragment[] | null>(null);

  const goTo = (next: Stage) => {
    // A new visit to the tube starts a fresh tube, so drop the old results
    if (next === "tube" || next === "graph") {
      setSnapshot(null);
      setSurvivors(null);
    }
    if (next === "filter") setSurvivors(null);
    setStage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const choosePreset = (id: PresetId) => {
    setSetup(buildSetup(id));
    setSnapshot(null);
    setSurvivors(null);
  };

  return (
    <div className="app">
      <header className="app-head">
        <div className="brand">
          <img src="/helix.svg" width="32" height="36" alt="" />
          Adleman’s Tube
        </div>
        <Stepper
          stage={stage}
          reachable={{
            graph: true,
            tube: true,
            filter: snapshot !== null,
            result: survivors !== null,
          }}
          onSelect={goTo}
        />
        <button className="notes-link" onClick={() => notes.current?.showModal()}>
          <Icon name="book" />
          Experiment guide
        </button>
      </header>
      <dialog ref={notes} aria-labelledby="guide-title">
        <div className="dialog-head">
          <h2 id="guide-title">Experiment guide</h2>
          <button className="tool" aria-label="Close guide" onClick={() => notes.current?.close()}>
            <Icon name="close" />
          </button>
        </div>
        <p>
          Adleman’s Tube simulates a search for a Hamiltonian path. You need to follow the arrows
          from start to end and visit every vertex exactly once.
        </p>
        <h3>Graph</h3>
        <p>
          Choose a graph and inspect the strands. Each vertex gets 20 random bases. An edge joins
          two vertices by matching the last 10 bases of one and the first 10 of the next.
        </p>
        <h3>Tube</h3>
        <p>
          Watch fragments collide and join. The simulation decides which ends fit using the graph’s
          connections. Pause to inspect a fragment or use Peek to spot complete paths. Changing the
          mix or copy count starts a fresh tube.
        </p>
        <h3>Filter</h3>
        <p>
          Stop the tube to check the endpoints, path length and presence of every vertex. Run each
          filter separately to see which paths it removes.
        </p>
        <h3>Result</h3>
        <p>
          Compare the surviving paths and read their DNA sequences. Every preset has a solution, but
          a run can miss it. Try again with more copies or let the tube run longer.
        </p>
      </dialog>

      <main>
        {stage === "graph" && (
          <GraphStage setup={setup} onPreset={choosePreset} onNext={() => goTo("tube")} />
        )}
        {stage === "tube" && (
          <TubeStage
            setup={setup}
            copies={copies}
            onCopiesChange={setCopies}
            balanced={balanced}
            onBalancedChange={setBalanced}
            speed={speed}
            onSpeedChange={setSpeed}
            onFinish={(tube) => {
              setSnapshot(tube);
              setSurvivors(null);
              setStage("filter");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
        {stage === "filter" && snapshot && (
          <FilterStage
            graph={setup.graph}
            snapshot={snapshot}
            onBack={() => goTo("tube")}
            onResult={(s) => {
              setSurvivors(s);
              setStage("result");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
        {stage === "result" && survivors && snapshot && (
          <ResultStage
            setup={setup}
            survivors={survivors}
            poolSize={snapshot.particles.length}
            copies={copies}
            onBackToTube={() => goTo("tube")}
            onMoreCopies={() => {
              setCopies((c) => Math.min(300, c * 2));
              goTo("tube");
            }}
            onRestart={() => goTo("graph")}
          />
        )}
      </main>

      <footer className="app-foot muted small">
        <span>
          Based on L. Adleman,{" "}
          <cite>Molecular Computation of Solutions to Combinatorial Problems</cite>
        </span>
        <span>Science 266 (1994)</span>
      </footer>
    </div>
  );
}

export default App;
