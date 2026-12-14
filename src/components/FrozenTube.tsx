import { useLayoutEffect, useRef } from "react";
import { drawTube } from "../sim/render.ts";
import type { Particle, TubeSnapshot } from "../sim/tube.ts";

interface LayerProps {
  snapshot: TubeSnapshot;
  particles: Particle[];
}

function Layer({ snapshot, particles }: LayerProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(snapshot.width * dpr);
    canvas.height = Math.round(snapshot.height * dpr);
    drawTube(canvas.getContext("2d")!, { particles, flashes: [] }, dpr, null, false);
  }, [snapshot, particles]);

  return <canvas ref={ref} style={{ maxHeight: snapshot.height }} aria-hidden="true" />;
}

interface Props {
  snapshot: TubeSnapshot;
  kept: Particle[];
  removed?: Particle[];
  step: number;
}

export function FrozenTube({ snapshot, kept, removed, step }: Props) {
  return (
    <div
      className="tube-glass frozen-tube"
      role="img"
      aria-label={`Frozen tube with ${kept.length} fragments remaining`}
    >
      <Layer snapshot={snapshot} particles={kept} />
      {/* Fade only the newly rejected fragments. The retained layer never moves. */}
      {removed && removed.length > 0 && (
        <Layer key={step} snapshot={snapshot} particles={removed} />
      )}
      {kept.length === 0 && <span className="tube-banner">No fragments remain</span>}
    </div>
  );
}
