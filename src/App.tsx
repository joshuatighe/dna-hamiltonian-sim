import { useState } from "react";
import "./App.css";
import { FilterStage } from "./components/FilterStage.tsx";
import { GraphStage } from "./components/GraphStage.tsx";
import { ResultStage } from "./components/ResultStage.tsx";
import { Stepper } from "./components/Stepper.tsx";
import { TubeStage } from "./components/TubeStage.tsx";
import type { Fragment } from "./dna.ts";
import { buildSetup, type GraphSetup, type PresetId } from "./sim/graphs.ts";
import type { Stage } from "./stages.ts";

function App() {
  const [setup, setSetup] = useState<GraphSetup>(() => buildSetup("adleman"));
  const [stage, setStage] = useState<Stage>("graph");
  const [copies, setCopies] = useState(100);
  const [balanced, setBalanced] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [pool, setPool] = useState<Fragment[] | null>(null);
  const [survivors, setSurvivors] = useState<Fragment[] | null>(null);

  const goTo = (next: Stage) => {
    // A new visit to the tube starts a fresh tube, so drop the old results
    if (next === "tube" || next === "graph") {
      setPool(null);
      setSurvivors(null);
    }
    if (next === "filter") setSurvivors(null);
    setStage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const choosePreset = (id: PresetId) => {
    setSetup(buildSetup(id));
    setPool(null);
    setSurvivors(null);
  };

  return (
    <div className="app">
      <header className="app-head">
        <div className="brand">
          <span className="brand-mark">🧬</span>
          <div>
            <h1>Adleman's Tube</h1>
            <p className="muted">
              Solving a Hamiltonian path problem with DNA, one collision at a time
            </p>
          </div>
        </div>
        <Stepper
          stage={stage}
          reachable={{ graph: true, tube: true, filter: pool !== null, result: survivors !== null }}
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
            onFinish={(fragments) => {
              setPool(fragments);
              setSurvivors(null);
              setStage("filter");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
        {stage === "filter" && pool && (
          <FilterStage
            graph={setup.graph}
            pool={pool}
            onBack={() => goTo("tube")}
            onResult={(s) => {
              setSurvivors(s);
              setStage("result");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        )}
        {stage === "result" && survivors && pool && (
          <ResultStage
            setup={setup}
            survivors={survivors}
            poolSize={pool.length}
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
        After L. Adleman, "Molecular Computation of Solutions to Combinatorial Problems", Science
        266 (1994). The DNA rules live in <code>src/dna.ts</code>; this page only decides when
        strands touch.
      </footer>
    </div>
  );
}

export default App;
