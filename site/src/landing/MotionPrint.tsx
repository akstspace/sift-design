import { useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { IconArrowUpRight, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import { SiftMotion } from "@sift-design/ui/sift-motion";
import { at } from "../base";

// A ribbon through the two turns of the Sift mark. At the waist the
// outside contour becomes the inside contour of the next bend.
const contours = Array.from({ length: 17 }, (_, i) => {
  const t = i / 16;
  const offset = (t - 0.5) * 70;
  const r = 62 - offset;
  const s = 62 + offset;
  const waist = 180 - offset;
  return `M${326 - 52 * t} ${waist - 2 * r} H164 A${r} ${r} 0 0 0 164 ${waist} H236 A${s} ${s} 0 0 1 236 ${waist + 2 * s} H${134 + t * 38}`;
});

function Ribbon() {
  return (
    <svg viewBox="0 0 400 360" aria-hidden className="print-ribbon">
      <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
        {contours.map((d, i) => (
          <path key={i} d={d} pathLength="100" style={{ animationDelay: `${-i * 0.12}s` }} />
        ))}
      </g>
      <circle cx="87" cy="282" r="34" fill="var(--coral)" />
    </svg>
  );
}

const prints = ["ribbon", "orb", "morph", "constellation"] as const;

export function MotionPrint() {
  const [selected, select] = useState<(typeof prints)[number]>("ribbon");
  const [paused, pause] = useState(false);
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const visible = useInView(ref);
  const still = paused || !visible || !!reduced;
  return (
    <figure className="motion-print" ref={ref} data-still={still} aria-label="Motion studies">
      <div className="print-art" key={selected}>
        {selected === "ribbon" ? <Ribbon /> : <SiftMotion variant={selected} size={320} paused={still} />}
      </div>
      <figcaption>
        <div className="print-picker" role="group" aria-label="Choose a motion study">
          {prints.map((name) => (
            <button type="button" key={name} aria-pressed={selected === name} onClick={() => select(name)}>
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
          {!reduced && (
            <Button
              size="icon"
              variant="ghost"
              onClick={() => pause(!paused)}
              aria-label={paused ? "Play study" : "Pause study"}
            >
              {paused ? <IconPlayerPlay aria-hidden /> : <IconPlayerPause aria-hidden />}
            </Button>
          )}
        </div>
        <a href={at("/components/sift-motion")}>
          Explore Sift Motion <IconArrowUpRight aria-hidden size={16} />
        </a>
      </figcaption>
    </figure>
  );
}
