import { useLayoutEffect, useRef, type PointerEvent } from "react";
import { drawTube } from "../sim/render.ts";
import { hitTest, type Particle, type TubeSnapshot } from "../sim/tube.ts";

interface LayerProps {
  snapshot: TubeSnapshot;
  particles: Particle[];
  hoverId?: number | null;
}

function Layer({ snapshot, particles, hoverId = null }: LayerProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(snapshot.width * dpr);
    const height = Math.round(snapshot.height * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    drawTube(canvas.getContext("2d")!, { particles, flashes: [] }, dpr, hoverId, false);
  }, [snapshot, particles, hoverId]);

  return <canvas ref={ref} style={{ maxHeight: snapshot.height }} aria-hidden="true" />;
}

interface Props {
  snapshot: TubeSnapshot;
  kept: Particle[];
  removed?: Particle[];
  step: number;
  hoverId: number | null;
  onInspect: (particle: Particle | null) => void;
}

export function FrozenTube({ snapshot, kept, removed, step, hoverId, onInspect }: Props) {
  const inspect = (event: PointerEvent<HTMLDivElement>) => {
    // Undo the centered object-fit: contain scaling after a viewport resize.
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width / snapshot.width, rect.height / snapshot.height);
    const x = (event.clientX - rect.left - rect.width / 2) / scale + snapshot.width / 2;
    const y = (event.clientY - rect.top - rect.height / 2) / scale + snapshot.height / 2;
    onInspect(hitTest(kept, x, y));
  };

  return (
    <div
      className="tube-glass frozen-tube"
      role="img"
      aria-label={`Frozen tube with ${kept.length} fragments remaining`}
      onPointerMove={inspect}
      onPointerDown={inspect}
      onPointerLeave={(event) => {
        if (event.pointerType !== "touch") onInspect(null);
      }}
    >
      <Layer snapshot={snapshot} particles={kept} hoverId={hoverId} />
      {/* Fade only the newly rejected fragments. The retained layer never moves. */}
      {removed && removed.length > 0 && (
        <Layer key={step} snapshot={snapshot} particles={removed} />
      )}
      {kept.length === 0 && <span className="tube-banner">No fragments remain</span>}
    </div>
  );
}
