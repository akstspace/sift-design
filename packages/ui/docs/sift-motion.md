# Sift Motion

## Sift Motion

When: show activity, measured progress or the outcome of an action. These original Sift patterns use React, SVG and CSS. Import the kit theme, which includes `motion/sift-motion.css`.

```tsx
import { SiftMotion } from "@sift-design/ui/sift-motion";

<SiftMotion variant="converge" size={32} label="Searching notes" />
<SiftMotion variant="segments" value={percentUploaded} label="Uploading report" />
<SiftMotion variant="tokens" text={partialAnswer} />
<SiftMotion variant="orb" level={inputLevel} label="Listening" />
```

Use one signal at a time. If nearby text already names the activity, omit the graphic’s label to make it decorative. Give each progress bar a label. Announce important changes separately in a status region. Unmount looping effects when work stops. Mount completion effects when the outcome is known, not after a timer.

| Family | Variants | Input |
| --- | --- | --- |
| Loaders | `orbit`, `helix`, `magnetic`, `ripple`, `fold`, `breathe`, `morph` | Show while waiting for a response. |
| Progress | `segments`, `liquid`, `radial`, `steps`, `stripes`, `waveform`, `indeterminate` | Pass a measured `value` from 0 to 100. Use `indeterminate` without a value if the total is unknown. |
| Thinking | `constellation`, `reasoning`, `converge`, `dots`, `matrix` | Show while a request is active. |
| Generation | `stream`, `tokens`, `shimmer`, `cursor`, `materialize` | Append incoming content to `text`. Text inherits the surrounding font. |
| Agents | `orchestrate`, `parallel`, `tool`, `handoff`, `pipeline` | Pair with the agent’s name and current action. These are activity symbols, not execution logs. |
| Voice | `orb`, `frequency`, `soundwave`, `listen`, `transcribe` | Pass a normalized `level` from 0 to 1 to drive the orb center or bar heights. Without it these are illustrative loops, not audio measurements. |
| Completion | `check`, `bloom`, `resolve`, `retry` | Mount once per event. Use a new React key for the next event. |
| Skeletons | `adaptive`, `writing`, `conversation`, `code`, `document`, `table` | Choose the closest layout and mark the loading region busy. |

`size` sets the graphic width in pixels (default 56). Linear meters and skeletons use three times that width, capped by the container. `speed` multiplies playback rate (0.1 to 4). `paused` freezes animations, not data changes. `color` accepts a CSS color and defaults to `var(--accent)`. Reduced motion removes animation and shows the final state.
