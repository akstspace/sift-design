import { useState } from "react";
import { Button } from "@sift-design/ui/button";
import {
  motionFamilies,
  SiftMotion,
  type SiftVariant,
  type SiftMotionProps,
} from "@sift-design/ui/sift-motion";
import "./motion-lab.css";

const families = Object.keys(motionFamilies) as (keyof typeof motionFamilies)[];
const names: Partial<Record<SiftVariant, string>> = {
  orb: "Audio orb",
  helix: "Double helix",
  magnetic: "Magnetic dots",
  fold: "Folding grid",
  breathe: "Breathing rings",
  matrix: "Matrix scan",
  orchestrate: "Orchestration",
  tool: "Tool activity",
  converge: "Convergence",
  soundwave: "Sound wave",
  listen: "Listening pulse",
  dots: "Thinking dots",
  liquid: "Liquid fill",
  resolve: "State change",
  retry: "Retry",
  stream: "Live text",
  writing: "Text lines",
};
const title = (v: SiftVariant) => names[v] ?? v[0].toUpperCase() + v.slice(1);
const belongs = <T extends SiftVariant>(variants: readonly T[], v: SiftVariant): v is T =>
  (variants as readonly string[]).includes(v);
function sample(variant: SiftVariant, value: number, text: string): SiftMotionProps {
  if (belongs(motionFamilies.Generation, variant)) return { variant, text };
  if (belongs(motionFamilies.Progress, variant) && variant !== "indeterminate")
    return { variant, value, label: "Preview progress" };
  return { variant, label: title(variant) };
}
export default function MotionLab() {
  const [family, select] = useState<keyof typeof motionFamilies>("Loaders");
  const [variant, set] = useState<SiftVariant>("orbit");
  const [speed, tempo] = useState(1),
    [size, resize] = useState(128),
    [value, measure] = useState(64);
  const [color, tint] = useState("var(--accent)"),
    [paused, pause] = useState(false),
    [take, replay] = useState(0);
  const [text, write] = useState("Checking the latest notes"),
    [copied, copy] = useState("");
  const props = { ...sample(variant, value, text), size, speed, color };
  const snippet = `<SiftMotion ${Object.entries(props)
    .map(([key, val]) => `${key}={${JSON.stringify(val)}}`)
    .join(" ")} />`;
  const choose = (v: SiftVariant) => {
    set(v);
    replay((n) => n + 1);
    copy("");
  };
  const range = (
    name: string,
    num: number,
    min: number,
    max: number,
    step: number,
    unit: string,
    update: (n: number) => void,
  ) => (
    <label>
      {name}
      <span className="font-mono">
        {num}
        {unit}
      </span>
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={(e) => update(+e.target.value)}
      />
    </label>
  );
  return (
    <section id="sift-motion" aria-label="Sift Motion" className="sm-lab">
      <div className="flex flex-wrap gap-1" role="group" aria-label="Motion family">
        {families.map((f) => (
          <Button
            key={f}
            size="sm"
            variant={f === family ? "default" : "ghost"}
            aria-pressed={f === family}
            onClick={() => {
              select(f);
              choose(motionFamilies[f][0]);
            }}
          >
            {f}
          </Button>
        ))}
      </div>
      <div className="sm-bench" data-specimen="sift-motion">
        <div className="sm-stage">
          <h3>{title(variant)}</h3>
          <div aria-live="off" style={{ fontSize: family === "Generation" ? size / 6 : undefined }}>
            <SiftMotion key={take} {...props} paused={paused} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => pause(!paused)}>
              {paused ? "Resume" : "Pause"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                pause(false);
                replay(take + 1);
              }}
            >
              Replay
            </Button>
          </div>
        </div>
        <div className="sm-settings">
          {family === "Generation" ? (
            <label>
              Sample text
              <input type="text" value={text} onChange={(e) => write(e.target.value)} />
            </label>
          ) : (
            range("Size", size, 24, 192, 8, " px", resize)
          )}
          {range("Speed", speed, 0.25, 2, 0.25, "×", tempo)}
          {"value" in props && range("Progress", value, 0, 100, 1, "%", measure)}
          <label>
            Color
            <select value={color} onChange={(e) => tint(e.target.value)}>
              <option value="var(--accent)">Sea</option>
              <option value="var(--ink)">Ink</option>
              <option value="var(--muted)">Muted</option>
            </select>
          </label>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(snippet);
                copy(snippet);
              } catch {
                copy("failed");
              }
            }}
          >
            {copied === snippet ? "Copied" : "Copy JSX"}
          </Button>
          {copied === "failed" && <code className="break-all select-all">{snippet}</code>}
        </div>
        <div className="sm-strip">
          {motionFamilies[family].map((v) => (
            <button type="button" key={v} onClick={() => choose(v)} aria-pressed={v === variant}>
              <span aria-hidden="true">
                <SiftMotion
                  {...sample(v, value, "Draft")}
                  size={42}
                  paused={paused}
                  color={color}
                  speed={speed}
                />
              </span>
              {title(v)}
            </button>
          ))}
        </div>
      </div>
      <p className="text-muted-foreground text-sm">
        Select a sample to inspect it. Replay starts one-time effects again. Your device’s reduced motion
        setting takes priority.
      </p>
    </section>
  );
}
