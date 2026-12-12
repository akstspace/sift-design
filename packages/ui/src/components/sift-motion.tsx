import { useId, type CSSProperties, type ReactNode } from "react";

export const motionFamilies = {
  Loaders: ["orbit", "helix", "magnetic", "ripple", "fold", "breathe", "morph"],
  Progress: ["segments", "liquid", "radial", "steps", "stripes", "waveform", "indeterminate"],
  Thinking: ["constellation", "reasoning", "converge", "dots", "matrix"],
  Generation: ["stream", "tokens", "shimmer", "cursor", "materialize"],
  Agents: ["orchestrate", "parallel", "tool", "handoff", "pipeline"],
  Voice: ["orb", "frequency", "soundwave", "listen", "transcribe"],
  Completion: ["check", "bloom", "resolve", "retry"],
  Skeletons: ["adaptive", "writing", "conversation", "code", "document", "table"],
} as const;
export type SiftVariant = (typeof motionFamilies)[keyof typeof motionFamilies][number];
type Meter = Exclude<(typeof motionFamilies.Progress)[number], "indeterminate">;
type TextEffect = (typeof motionFamilies.Generation)[number];
export type SiftMotionProps = {
  size?: number;
  speed?: number;
  paused?: boolean;
  color?: string;
  className?: string;
  level?: number;
} & (
  | { variant: Meter; value: number; label: string }
  | { variant: TextEffect; text: string; label?: string }
  | { variant: Exclude<SiftVariant, Meter | TextEffect>; label?: string }
);

const repeat = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));
const clamp = (n: number, max = 1) => (Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0);
const phase = (n: number) => ({ animationDelay: `calc(var(--cycle) * ${-n})` });
const ring = (r: number, width = 1) => (
  <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth={width} />
);

function signal(v: SiftVariant, level?: number) {
  switch (v) {
    case "orbit":
    case "orb":
    case "reasoning": {
      const count = v === "orbit" ? 3 : v === "orb" ? 24 : 10;
      return (
        <g className="sm-turn">
          {repeat(count, (i) => (
            <g key={i} transform={`rotate(${(i * 180) / count} 50 50)`}>
              <ellipse
                cx="50"
                cy="50"
                rx={v === "orb" ? 12 + i * 0.97 : 16}
                ry="42"
                stroke="currentColor"
                fill="none"
                strokeWidth={v === "orb" ? 1 : 2}
                opacity={v === "orb" ? 0.56 : 0.7}
                className={v === "orbit" ? undefined : "sm-fold"}
                style={phase(i / count)}
              />
              {v === "orbit" && <circle cx="50" cy="8" r="5" />}
            </g>
          ))}
          <circle
            cx="50"
            cy="50"
            r={level === undefined ? 6 : 3 + level * 11}
            className={level === undefined ? "sm-beat" : undefined}
          />
        </g>
      );
    }
    case "helix":
      return repeat(11, (i) => {
        const h = 28 * Math.sin(i * 0.62 + 0.4);
        return (
          <g key={i} transform={`translate(${5 + i * 9} 50)`}>
            <g className="sm-twist" style={phase(i / 11)}>
              <path d={`M0 ${-h}V${h}`} stroke="currentColor" strokeOpacity=".38" strokeWidth="2" />
              <circle cy={h} r="4" />
              <circle cy={-h} r="3" opacity=".55" />
            </g>
          </g>
        );
      });
    case "magnetic":
    case "converge":
    case "bloom":
      return (
        <>
          {repeat(v === "magnetic" ? 6 : 24, (i) => (
            <g key={i} transform={`rotate(${i * (v === "magnetic" ? 60 : 15)} 50 50)`}>
              <circle
                cx="50"
                cy={8 + (i % 3) * 4}
                r={v === "magnetic" ? 6 : 2 + (i % 3) * 0.55}
                className={v === "bloom" ? "sm-burst" : "sm-pull"}
                style={v === "bloom" ? undefined : phase(i * 0.133)}
              />
            </g>
          ))}
          {v === "bloom" ? check() : <circle cx="50" cy="50" r="10" className="sm-beat" />}
        </>
      );
    case "ripple":
    case "breathe":
    case "listen":
      return (
        <>
          {repeat(4, (i) => (
            <g key={i} className={v === "breathe" ? "sm-breathe" : "sm-wave"} style={phase(i / 4)}>
              {ring(v === "breathe" ? 22 + i * 7 : 46, 2)}
            </g>
          ))}
          {v === "listen" ? (
            <rect x="42" y="33" width="16" height="34" rx="8" />
          ) : (
            <circle cx="50" cy="50" r="6" />
          )}
        </>
      );
    case "fold":
    case "matrix": {
      const n = v === "fold" ? 3 : 7;
      return repeat(n * n, (i) => {
        const x = i % n,
          y = Math.floor(i / n),
          s = 84 / n;
        return (
          <rect
            key={i}
            x={9 + x * s}
            y={9 + y * s}
            width={s - 2}
            height={s - 2}
            rx={n === 3 ? 5 : 3}
            className={n === 3 ? "sm-fold" : "sm-beat"}
            style={phase((x + y * 1.6) / (n * 1.5))}
          />
        );
      });
    }
    case "morph":
      return (
        <g className="sm-turn">
          {repeat(5, (i) => (
            <rect
              key={i}
              x={10 + i * 5}
              y={10 + i * 5}
              width={80 - i * 10}
              height={80 - i * 10}
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              rx="12"
              className="sm-morph"
              style={phase(i * 0.09)}
            />
          ))}
        </g>
      );
    case "constellation": {
      const points = repeatPoints();
      return (
        <g className="sm-turn">
          {points.map(([x, y], i) => (
            <g key={i}>
              <path
                d={`M${points[(i + 7) % points.length].join(" ")} L${x} ${y} L${points[(i + 3) % points.length].join(" ")}`}
                fill="none"
                stroke="currentColor"
                opacity=".34"
              />
              <circle cx={x} cy={y} r={2 + (i % 4)} className="sm-beat" style={phase(i * 0.17)} />
            </g>
          ))}
        </g>
      );
    }
    case "dots":
      return repeat(3, (i) => (
        <circle key={i} cx={24 + 26 * i} cy="50" r="9" className="sm-beat" style={phase(1 - i * 0.15)} />
      ));
    case "frequency":
    case "soundwave":
    case "transcribe":
      return repeat(17, (i) => {
        const h =
          4 +
          (v === "frequency" ? Math.abs(Math.cos(i * 2.7)) * 54 : Math.sin((i * Math.PI) / 16) ** 2 * 65) *
            (level ?? 1);
        return (
          <rect
            key={i}
            x={2 + i * 5.7}
            width="4"
            y={v === "frequency" ? 80 - h : 50 - h / 2}
            height={h}
            rx="2"
            className={level === undefined ? "sm-bars" : undefined}
            style={phase(i * 0.18)}
          />
        );
      }).concat(
        v === "transcribe" ? (
          <path key="line" d="M10 92h50m6 0h22" stroke="currentColor" strokeWidth="4" />
        ) : null,
      );
    case "tool":
      return (
        <g className="sm-turn">
          {ring(30, 3)}
          {ring(11, 7)}
          {repeat(8, (i) => (
            <rect key={i} transform={`rotate(${45 * i} 50 50)`} x="45" y="7" width="10" height="19" rx="4" />
          ))}
        </g>
      );
    case "handoff":
    case "parallel":
    case "pipeline":
    case "orchestrate": {
      const rows = v === "parallel" || v === "orchestrate" ? [20, 50, 80] : [50];
      return rows.map((y, i) => {
        const a = v === "orchestrate" ? 50 : y,
          d = `M9 ${a}C30 ${a} 25 ${y} 50 ${y} S70 ${a} 91 ${a}`;
        return (
          <g key={i}>
            <path d={d} stroke="currentColor" fill="none" strokeWidth="2" opacity=".35" />
            <path
              d={d}
              pathLength="100"
              stroke="currentColor"
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="8 92"
              className="sm-route"
              style={phase(i / 3)}
            />
            {(v === "handoff" ? [9, 91] : v === "pipeline" ? [9, 36, 64, 91] : [9, 50, 91]).map((x) => (
              <circle key={x} cx={x} cy={x === 50 ? y : a} r="7" />
            ))}
          </g>
        );
      });
    }
    case "retry":
      return (
        <g className="sm-retry">
          <path
            d="M80 42A31 31 0 1 0 77 66M61 35L81 44 89 23"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );
    case "check":
    case "resolve":
      return (
        <>
          {v === "resolve" ? (
            <rect className="sm-resolve" x="10" y="10" width="80" height="80" rx="40" opacity=".16" />
          ) : (
            ring(42, 4)
          )}
          {check()}
        </>
      );
    default:
      return null;
  }
}
function repeatPoints() {
  return Array.from({ length: 18 }, (_, i) => {
    const r = 10 + i * 2;
    return [50 + r * Math.cos(i * 2.4), 50 + r * Math.sin(i * 2.4)];
  });
}
function check() {
  return (
    <path
      d="M30 50l14 14 27-30"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      strokeWidth="8"
      pathLength="1"
      className="sm-check"
    />
  );
}

function meter(v: Meter, p: number, id: string) {
  if (v === "radial")
    return (
      <svg viewBox="0 0 100 100">
        <g opacity=".18">{ring(43, 7)}</g>
        <g transform="rotate(-90 50 50)">
          <circle
            className="sm-meter"
            r="43"
            cx="50"
            cy="50"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={100 - p}
            stroke="currentColor"
            strokeWidth="7"
            fill="none"
          />
        </g>
        <text x="50" y="57" textAnchor="middle" fontSize="20" fontFamily="var(--font-code)">
          {Math.round(p)}%
        </text>
      </svg>
    );
  const n = v === "steps" ? 5 : v === "segments" ? 24 : v === "waveform" ? 48 : 1;
  const track = repeat(n, (i) => {
    const h = v === "waveform" ? 4 + 32 * Math.sin(i * 0.39) ** 2 * Math.sin((i * Math.PI) / n) ** 2 : 14;
    return (
      <rect
        key={i}
        x={(i * 240) / n}
        y={24 - h / 2}
        width={240 / n - (n === 1 ? 0 : n === 5 ? 5 : 2)}
        height={h}
        rx={n === 1 ? 7 : 2}
      />
    );
  });
  return (
    <svg viewBox="0 0 240 48">
      <defs>
        <clipPath id={id}>{track}</clipPath>
      </defs>
      <g opacity=".17">{track}</g>
      <g clipPath={`url(#${id})`}>
        <g className="sm-meter" style={{ transform: `translateX(${p - 100}%)` }}>
          <rect width="240" height="48" />
          {p > 0 && p < 100 && v === "liquid" && (
            <path className="sm-bars" d="M240 12Q222 22 240 27T240 40" fill="var(--surface)" opacity=".62" />
          )}
          {p > 0 && p < 100 && v === "stripes" && (
            <path
              className="sm-stripes"
              d="M-24 34H260"
              stroke="var(--surface)"
              opacity=".4"
              strokeWidth="40"
              strokeDasharray="5 7"
            />
          )}
        </g>
      </g>
    </svg>
  );
}
const layouts = {
  adaptive: [90, 64, 75],
  writing: [96, 72, 48, 22],
  conversation: [67, -53, 80],
  code: [60, 84, 48, 66, 21],
  document: [42, 0, 96, 88, 81, 91, 62],
  table: [96, 96, 96, 96],
};
function skeleton(v: keyof typeof layouts) {
  const rows = layouts[v];
  return (
    <svg viewBox={`0 0 100 ${rows.length * 9}`}>
      <g opacity=".45">
        {rows.map((w, i) => (
          <g
            key={i}
            className="sm-fade"
            style={phase(1 - i * 0.1)}
            transform={`translate(${w < 0 ? 98 + w : v === "code" && i > 0 && i < 4 ? 12 : 2} ${i * 9 + 1})`}
          >
            {v === "table" ? (
              [24, 46, 16].map((width, j) => (
                <rect key={j} x={[0, 29, 80][j]} width={width} height="5" rx="1" />
              ))
            ) : (
              <rect width={Math.abs(w)} height={v === "conversation" ? 7 : 4} rx="2" />
            )}
          </g>
        ))}
      </g>
    </svg>
  );
}

export function SiftMotion(props: SiftMotionProps) {
  const id = useId(),
    { variant: v, label, paused, size = 56, speed = 1, color = "var(--accent)", level, className } = props;
  const p = "value" in props ? clamp(props.value, 100) : undefined;
  const progress = p !== undefined || v === "indeterminate";
  const wide = v in layouts || (progress && v !== "radial");
  const style = {
    color,
    "--cycle": `${1.8 / Math.max(0.1, clamp(speed, 4))}s`,
    width: "text" in props ? undefined : size * (wide ? 3 : 1),
  } as CSSProperties;
  return (
    <span
      data-slot="sift-motion"
      data-effect={v}
      data-paused={paused || undefined}
      className={className}
      style={style}
      role={progress ? "progressbar" : label ? "img" : undefined}
      aria-label={label}
      aria-valuenow={p}
      aria-hidden={(!label && !("text" in props)) || undefined}
    >
      {"text" in props ? (
        v === "tokens" ? (
          props.text.split(/(\s+)/).map((part, i) => (
            <span key={i} style={{ animationDelay: `calc(var(--cycle) * ${Math.min(i, 20) * 0.015})` }}>
              {part}
            </span>
          ))
        ) : (
          props.text
        )
      ) : p !== undefined ? (
        meter(v as Meter, p, id)
      ) : v === "indeterminate" ? (
        <span className="sm-track">
          <span />
        </span>
      ) : v in layouts ? (
        skeleton(v as keyof typeof layouts)
      ) : (
        <svg viewBox="0 0 100 100">{signal(v, level === undefined ? undefined : clamp(level))}</svg>
      )}
    </span>
  );
}
