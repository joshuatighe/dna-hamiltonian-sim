import { Icon } from "./Icon.tsx";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { canJoin, fragmentToPath, Vertex, type Fragment, type Graph } from "../dna.ts";
import { SURVIVOR_COLOR, vertexColor } from "../sim/colors.ts";
import type { GraphSetup } from "../sim/graphs.ts";
import { drawTube } from "../sim/render.ts";
import { strandCounts, TubeSim, type TubeSnapshot, type TubeStats } from "../sim/tube.ts";
import { FragmentStrand } from "./FragmentStrand.tsx";
import { PathChips } from "./PathChips.tsx";

const TUBE_HEIGHT = 540;
const SPEEDS = [0.25, 0.5, 1, 2, 4, 8];
const SPARK_POINTS = 120;

interface Props {
  setup: GraphSetup;
  copies: number;
  onCopiesChange: (n: number) => void;
  balanced: boolean;
  onBalancedChange: (b: boolean) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  onFinish: (snapshot: TubeSnapshot) => void;
}

// What can stick to each end of a fragment, according to canJoin
const endPartners = (f: Fragment, graph: Graph, side: "left" | "right") => {
  const edges = graph.getAllEdges();
  const end = side === "left" ? f[0] : f[f.length - 1];
  if (end instanceof Vertex) {
    const fits = edges.filter((e) => (side === "left" ? canJoin([e], f) : canJoin(f, [e])));
    return fits.map((e) => `e${e.from.id}${e.to.id}`);
  }
  const fits = graph.vertices.filter((v) => (side === "left" ? canJoin([v], f) : canJoin(f, [v])));
  return fits.map((v) => `v${v.id}`);
};

function EndInfo({ f, graph, side }: { f: Fragment; graph: Graph; side: "left" | "right" }) {
  const end = side === "left" ? f[0] : f[f.length - 1];
  const name = end instanceof Vertex ? `v${end.id}` : `e${end.from.id}${end.to.id}`;
  const which = side === "left" ? "first" : "second";
  const partners = endPartners(f, graph, side);
  return (
    <li>
      <b>{side === "left" ? "Left" : "Right"} end:</b> {which} half of {name} (
      {end instanceof Vertex ? "top" : "bottom"} strand) dangles.{" "}
      {partners.length ? (
        <>
          Binds <code>{partners.join(", ")}</code>.
        </>
      ) : (
        <span className="capped">Nothing in this graph binds here: capped.</span>
      )}
    </li>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <svg className="sparkline" />;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const w = 200;
  const h = 40;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 2 - ((v - min) / Math.max(1, max - min)) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg className="sparkline" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
      <polyline points={pts} />
    </svg>
  );
}

export function TubeStage({
  setup,
  copies,
  onCopiesChange,
  balanced,
  onBalancedChange,
  speed,
  onSpeedChange,
  onFinish,
}: Props) {
  const { graph } = setup;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<TubeSim | null>(null);
  const mouseRef = useRef<{ x: number; y: number } | null>(null);

  const [playing, setPlaying] = useState(true);
  const [peek, setPeek] = useState(false);
  const [refill, setRefill] = useState(0);
  const [stats, setStats] = useState<TubeStats | null>(null);
  const [spark, setSpark] = useState<number[]>([]);
  const [hovered, setHovered] = useState<Fragment | null>(null);

  // The animation loop reads these through refs, so changing them doesn't restart it
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const peekRef = useRef(peek);
  useEffect(() => {
    playingRef.current = playing;
    speedRef.current = speed;
    peekRef.current = peek;
  }, [playing, speed, peek]);

  const counts = strandCounts(graph, copies, balanced);

  // One simulation per (graph, copies, mix, refill)
  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    let width = wrap.clientWidth || 900;
    let dpr = window.devicePixelRatio || 1;

    const sim = new TubeSim(graph, strandCounts(graph, copies, balanced), width, TUBE_HEIGHT);
    simRef.current = sim;
    const sparkValues: number[] = [];
    let sparkTick = 0;

    const size = () => {
      width = wrap.clientWidth || width;
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(TUBE_HEIGHT * dpr);
      sim.resize(width, TUBE_HEIGHT);
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(wrap);

    let raf = 0;
    let lastStats = -Infinity;
    let hoverId: number | null = null;

    const frame = (t: number) => {
      if (playingRef.current) {
        const s = speedRef.current;
        const substeps = Math.max(1, Math.round(s));
        for (let i = 0; i < substeps; i++) sim.step(s / substeps);
      }

      const mouse = mouseRef.current;
      const hit = mouse ? sim.hitTest(mouse.x, mouse.y) : null;
      const id = hit?.id ?? null;
      if (id !== hoverId) {
        hoverId = id;
        setHovered(hit?.fragment ?? null);
      }

      drawTube(ctx, sim, dpr, hoverId, peekRef.current);

      if (t - lastStats > 250) {
        lastStats = t;
        const st = sim.stats();
        setStats(st);
        if (playingRef.current && sparkTick++ % 2 === 0) {
          sparkValues.push(st.fragments);
          if (sparkValues.length > SPARK_POINTS) sparkValues.shift();
          setSpark([...sparkValues]);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      simRef.current = null;
    };
  }, [graph, copies, balanced, refill]);

  // Space toggles play/pause
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "BUTTON" || tag === "INPUT") return;
      e.preventDefault();
      setPlaying((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const inspect = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const finish = () => {
    const sim = simRef.current;
    if (!sim) return;
    playingRef.current = false;
    onFinish(sim.snapshot());
  };

  const V = graph.vertices.length;
  const settled = stats !== null && stats.ticks > 240 && stats.recentJoins === 0;
  const histMax = stats ? Math.max(1, ...stats.histogram) : 1;

  return (
    <>
      <div className="stage-head">
        <div>
          <h1>Reaction tube</h1>
          <p>
            Watch fragments join as they collide. Stop the simulation when you’re ready to filter.
          </p>
        </div>
        <button className="btn btn-primary" onClick={finish}>
          Stop &amp; filter <Icon name="arrow" />
        </button>
      </div>
      <div className="stage stage-tube">
        <section className="card tube-card">
          <div className="tube-toolbar">
            <button className="btn btn-icon" onClick={() => setPlaying((p) => !p)} title="Space">
              <Icon name={playing ? "pause" : "play"} size={16} />
              {playing ? "Pause" : "Play"}
            </button>
            <div className="segmented speed-control" role="group" aria-label="Speed">
              {SPEEDS.map((s) => (
                <button key={s} aria-pressed={s === speed} onClick={() => onSpeedChange(s)}>
                  {s < 1 ? `${s === 0.25 ? "¼" : "½"}×` : `${s}×`}
                </button>
              ))}
            </div>
            <label className="slider">
              <span>
                Copies <b>{copies}</b>
              </span>
              <input
                type="range"
                min={10}
                max={300}
                step={10}
                value={copies}
                onChange={(e) => onCopiesChange(Number(e.target.value))}
              />
            </label>
            <div className="segmented" role="group" aria-label="Mix">
              <button
                aria-pressed={balanced}
                onClick={() => onBalancedChange(true)}
                title="Each vertex strand gets copies × max(in-degree, out-degree)"
              >
                Balanced mix
              </button>
              <button
                aria-pressed={!balanced}
                onClick={() => onBalancedChange(false)}
                title="Every vertex and edge strand gets the same number of copies"
              >
                Equal copies
              </button>
            </div>
            <button className="btn btn-ghost" onClick={() => setRefill((r) => r + 1)}>
              <Icon name="refresh" size={15} />
              Refill
            </button>
          </div>

          <div
            className="tube-glass"
            ref={wrapRef}
            onPointerMove={inspect}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") mouseRef.current = null;
            }}
            onPointerDown={inspect}
          >
            <canvas ref={canvasRef} style={{ height: TUBE_HEIGHT }} />
            {settled && (
              <div className="tube-banner">No recent joins. This is a good time to filter.</div>
            )}
            {!playing && <div className="tube-paused">paused</div>}
          </div>

          <div className="tube-legend">
            {graph.vertices.map((v) => (
              <span key={v.id} className="legend-item">
                <span className="swatch" style={{ background: vertexColor(v.id) }} />v{v.id}
                {v === graph.start && " (start)"}
                {v === graph.end && " (end)"}
                <span className="muted"> ×{counts.vertex.get(v)}</span>
              </span>
            ))}
            <span className="legend-item muted">
              edges ×{counts.edge} each · {counts.total.toLocaleString()} strands poured in
            </span>
          </div>
        </section>

        <aside className="tube-side">
          <section className="card stat-card">
            <div className="stat-grid">
              <div className="stat">
                <span className="stat-value">{stats?.fragments.toLocaleString() ?? "—"}</span>
                <span className="stat-label">fragments in tube</span>
              </div>
              <div className="stat">
                <span className="stat-value">{stats?.joins.toLocaleString() ?? "—"}</span>
                <span className="stat-label">joins so far</span>
              </div>
              <div className="stat">
                <span className="stat-value">{stats?.longest ?? "—"}</span>
                <span className="stat-label">most vertices in one</span>
              </div>
              <div className="stat">
                <span className="stat-value">{stats?.recentJoins ?? "—"}</span>
                <span className="stat-label">recent joins</span>
              </div>
            </div>
            <Sparkline values={spark} />
            <p className="muted small">Fragments remaining over time</p>
          </section>

          <section className="card">
            <h3>Fragment lengths</h3>
            <div className="histogram">
              {stats?.histogram.map((count, i) => (
                <div key={i} className={`hist-col ${i === V ? "hist-target" : ""}`}>
                  <div className="hist-bar-wrap">
                    <div className="hist-bar" style={{ height: `${(count / histMax) * 100}%` }} />
                  </div>
                  <span className="hist-count">{count}</span>
                  <span className="hist-label">{i > V ? `>${V}` : i}</span>
                </div>
              ))}
            </div>
            <p className="muted small">
              Vertices per fragment. A Hamiltonian path has exactly {V}.
            </p>
            <label className="toggle">
              <input type="checkbox" checked={peek} onChange={(e) => setPeek(e.target.checked)} />
              <span>
                Peek at complete paths{" "}
                {peek && <b style={{ color: SURVIVOR_COLOR }}>({stats?.complete ?? 0} in tube)</b>}
              </span>
            </label>
          </section>

          <section className="card inspector">
            <h3>Inspector</h3>
            {hovered ? (
              <>
                <div className="inspector-strand">
                  <FragmentStrand fragment={hovered} half={14} strand={7} labels />
                </div>
                <div className="inspector-path">
                  Path: <PathChips path={fragmentToPath(hovered)} size="sm" />
                </div>
                <ul className="inspector-ends">
                  <EndInfo f={hovered} graph={graph} side="left" />
                  <EndInfo f={hovered} graph={graph} side="right" />
                </ul>
              </>
            ) : (
              <p className="muted small">Point to a fragment to inspect its path and open ends.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
