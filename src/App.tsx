import { useState } from "react";
import "./App.css";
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
          dna-hamiltonian-sim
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
      </header>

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
