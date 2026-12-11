# Controls and forms

Use the kit theme once, after Tailwind. It includes motion by default; do not import a second animation stylesheet or wrap individual controls in animation providers.

Choose controls for the values and actions your product needs. The snippets use a range of product examples; their fields and validation rules are illustrative. The separate live examples use fictional Fernbrook Greenhouse content, not a required feature set or storage model.

```tsx
// styles.css
// @import "tailwindcss";
// @import "@sift-design/ui/theme.css";
import { Button } from "@sift-design/ui/button";
```

## Shared sizes and behavior

Default height is **32px**, small **28px**, large **36px**; extra-small buttons remain 24px. Control radius is 8px, inner segmented surfaces 6px. Labels are Albert Sans 13px medium; help and validation text 12.5px. Counts and keys use IBM Plex Mono. Control borders use `--control-line`, focus uses a 2px `--focus-ring` with a 2px surface offset. Primary actions are slate/oatmeal in light and sea/slate in dark. Destructive buttons use `--danger-foreground`, not hardcoded white.

**Motion:** anything that travels or scales uses a shared spring. Color, border and focus-shadow feedback takes **140ms**, using the shared duration and easing variables, including controls composed through `FormControl`. No invalid control shakes; no gesture waits for an animation. Reduced motion removes travel, scale and springs, retaining short fades and instant state feedback. Built-in option popups keep their own interaction behavior.

### Shared spring settings

CSS curves are the generated `linear()` values in `tokens/tokens.css`, referenced directly rather than copied:

| Role | Token | Full settling duration | Corresponding motion preset |
| --- | --- | --- | --- |
| Press/release and held feedback | `--spring-press` | `--spring-press-duration`: **263ms** | `spring.press`: visualDuration **0.12**, bounce **0** |
| Small marks, switch travel, code fill, error reveal | `--spring-snappy` | `--spring-snappy-duration`: **358ms** | `spring.snappy`: visualDuration **0.2**, bounce **0.12** |
| Calendar arrival | `--spring-smooth` | `--spring-smooth-duration`: **538ms** | `spring.smooth`: visualDuration **0.28**, bounce **0** |
| Marks and calendar departures | `--spring-exit` | `--spring-exit-duration`: **335ms** | `spring.exit`: visualDuration **0.16**, bounce **0** |

These durations include a small final movement; the main response is visible in roughly 150–350ms. CSS transitions continue from their current value, so repeated input never resets a switch or check to an animation’s first frame. Shared selection movement uses `selectionSpring` (stiffness **700**, damping **48**, mass **0.6**) and continues smoothly when the target changes. Every press has an immediate **7% currentColor** highlight, fading on release over **140ms linear**.

## Button

Use for an action; use `asChild` with an anchor for navigation. Variants: `default`, `secondary`, `outline`, `ghost`, `plain` (a minimal text action), `destructive`, `link`. Sizes: `xs` 24, `sm` 28, `default` 32, `lg` 36; `icon-xs`, `icon-sm`, `icon`, `icon-lg` match those dimensions.

The additive `data-ui-button` marker preserves button styling and press feedback when an `asChild` trigger or close action supplies its own `data-slot`. Keep both attributes when copying composed controls.

Press/release: scale **1 ↔ 0.97**, **263ms `var(--spring-press)`** transition; color and pressed-highlight release **140ms linear**. `loading` makes the label transparent but retains it in layout and the accessibility tree, displays a centered spinner, sets `aria-busy`, and disables repeated submission. Spinner: **700ms linear** per revolution. Reduced motion removes scale; progress becomes a static named busy indicator. Do not combine `loading` with `asChild`; provide progress semantics on the linked element instead. Icon-only buttons need a name. Native disabled actions retain legibility and leave tab order.

```tsx
import { Button } from "@sift-design/ui/button";
<Button loading={saving} onClick={save}>Save document</Button>
<Button variant="plain" onClick={clear}>Clear filters</Button>
<Button variant="destructive" onClick={remove}>Delete draft</Button>
```

## Button group

Use for related actions or a stepper. `orientation="horizontal"` (default) or `vertical`; compose with any button variant/size. Borders join without double seams. No independent motion: children inherit button **263ms press spring / 140ms color**; reduced motion removes their scale. Name the group when the relationship is not obvious.

```tsx
import { ButtonGroup, ButtonGroupText } from "@sift-design/ui/button-group";
import { Button } from "@sift-design/ui/button";
<ButtonGroup aria-label="Ticket quantity">
  <Button variant="outline" aria-label="One fewer ticket" onClick={decrement}>−</Button>
  <ButtonGroupText className="font-mono">{tickets} tickets</ButtonGroupText>
  <Button variant="outline" aria-label="One more ticket" onClick={increment}>+</Button>
</ButtonGroup>
```

## Input

Use for one line of text, numbers or native dates. `controlSize="sm" | "default" | "lg"` avoids conflicting with the native input `size` attribute. No stylistic variants. Focus, border, invalid color and shadow: **140ms settle**, also in reduced motion; no travel. Pair with a label, a stable description ID, and `aria-invalid` when invalid. Avoid placeholder-only labels.

```tsx
import { Input } from "@sift-design/ui/input";
import { Label } from "@sift-design/ui/label";
<Label htmlFor="document-title">Document title</Label>
<Input id="document-title" placeholder="Autumn collection brief" aria-describedby="title-help" />
<p id="title-help">Use a title readers can recognize in search results.</p>
```

## Input group

Use to keep a prefix, suffix or inline action in one focus boundary. `InputGroupAddon` aligns `inline-start`, `inline-end`, `block-start` or `block-end`. `InputGroupButton` sizes: `xs`, `sm`, `icon-xs`, `icon-sm`. Base height 32px; textarea/block additions grow naturally. No separate variant. Focus: **140ms settle** on the outer group; embedded actions inherit button motion. Reduced motion retains shadow/color feedback. Name the actual input; decorative icons are hidden from assistive technology.

```tsx
import { InputGroup, InputGroupAddon, InputGroupInput } from "@sift-design/ui/input-group";
import { IconSearch } from "@tabler/icons-react";
<InputGroup>
  <InputGroupAddon><IconSearch aria-hidden="true" /></InputGroupAddon>
  <InputGroupInput aria-label="Search products" placeholder="Search products" />
</InputGroup>
```

## Input OTP

Use only for short verification codes, not ordinary text entry. Compose groups, slots and optional separators. Slots are 32px square, monospaced; no variants. **Motion:** a filled character pops **0.8 → 1** on **358ms `--spring-snappy`**, with a separate **80ms linear** fade. Reduced motion keeps only the fade. Focus shadow/color: **140ms settle**. Fake caret: **1000ms steps(2,jump-none)**, mounted only while the real input is focused; reduced motion keeps a steady caret. Native disabled and `aria-invalid` are supported. Label the single input and set `autoComplete="one-time-code"`, `inputMode` and `maxLength` appropriately.

```tsx
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@sift-design/ui/input-otp";
<InputOTP aria-label="Account verification code" maxLength={6} inputMode="numeric" autoComplete="one-time-code">
  <InputOTPGroup>{Array.from({ length: 6 }, (_, index) => <InputOTPSlot key={index} index={index} />)}</InputOTPGroup>
</InputOTP>
```

## Textarea

Use for multiline text such as notes, descriptions, or messages. Default minimum height 64px, content-sized; change rows/min-height for context, not fake single-line sizes. No variants. Focus and invalid color: **140ms settle**, unchanged with reduced motion. Native resizing and selection work. Associate label, descriptions and errors as for Input.

```tsx
import { Textarea } from "@sift-design/ui/textarea";
import { Label } from "@sift-design/ui/label";
<Label htmlFor="delivery-notes">Delivery instructions</Label>
<Textarea id="delivery-notes" defaultValue="Leave the parcel at reception." />
```

## Native select

Use for short, familiar option lists when built-in picker behavior is desirable. Sizes: `sm` 28px, `default` 32px, `lg` 36px. Use `NativeSelectOption` and `NativeSelectOptGroup`; no visual variants. Focus/border: **140ms settle**; the built-in picker owns popup behavior, including reduced motion. Provide a label; native keyboard, validation and touch behavior are preserved.

```tsx
import { NativeSelect, NativeSelectOption } from "@sift-design/ui/native-select";
<NativeSelect aria-label="Sort products" defaultValue="Featured">
  {["Featured", "Price: low to high", "Newest"].map(value => <NativeSelectOption key={value}>{value}</NativeSelectOption>)}
</NativeSelect>
```

## Time picker

Use for a time of day, such as a schedule or a reminder, instead of the browser's time input. `TimePicker` is a field that opens a `TimeWheel` in a popover; `TimeWheel` also works inline, for example inside a popover of your own. Values are 24-hour `"HH:mm"` strings, like `<input type="time">`. Props: `value` / `defaultValue` / `onValueChange`, `minuteStep` (default 5; values between steps round to the nearest), `hourCycle` 12 (default) or 24, `name` (submits the value with a form) and `disabled`.

Each column is a listbox that scroll-snaps under one shared band, so a wheel, a trackpad flick, touch, a click or the keyboard all work. Keys: Up and Down move by one, Page Up and Page Down by five, Home and End jump to the ends, Left and Right move between columns, and typing digits or "a" / "p" jumps to a match. **Now** picks the current time rounded to the step; **Done** closes the popover.

**Motion:** the popover uses the anchored spring preset (`--spring-snappy`). Rows scale and fade toward the edges with a scroll-driven animation, so depth follows the finger exactly. Columns set by the keyboard or a click scroll smoothly into place. Only changed field characters roll in on `spring.snappy` with a separate **140ms** fade; departing characters use the quicker, overshoot-free `spring.exit` and an **80ms** leave fade. Reduced motion: columns jump instead of scrolling smoothly, and the digits cross-fade instead of rolling.

**Accessibility:** give the field a visible label and pass its id as `aria-labelledby`, so the trigger reads as the label plus the time, for example "Appointment time, 4:30 PM". Columns are named Hour, Minute and AM or PM, and announce the selected option through `aria-activedescendant`.

```tsx
import { TimePicker } from "@sift-design/ui/time-picker";
import { Label } from "@sift-design/ui/label";
const [time, setTime] = useState("16:30");
<Label id="appointment-label">Appointment time</Label>
<TimePicker aria-labelledby="appointment-label" value={time} onValueChange={setTime} />
```

## Checkbox

Use for independent choices and checklist completion. One 16px visual size with a transparent 24px pointer hit area; wrapping labels are at least 24px tall. Supports `checked`, `defaultChecked`, `onCheckedChange`, `"indeterminate"`, disabled and invalid states. **Motion:** persistent marks draw with stroke-dashoffset **22 ↔ 0** and scale **0.55 ↔ 1**. Checking uses **358ms `--spring-snappy`** and a **140ms** fade; unchecking uses quicker, overshoot-free **335ms `--spring-exit`** and an **80ms** leave fade. Color follows in **140ms**. Rapid checks reverse those transitions in place. Reduced motion keeps **140ms in / 80ms out** fades, no animated draw or scale. Radix preserves mixed-state semantics and Space activation. Never communicate required confirmation only through color.

```tsx
import { Checkbox } from "@sift-design/ui/checkbox";
import { Label } from "@sift-design/ui/label";
<Label><Checkbox checked={inStockOnly} onCheckedChange={value => setInStockOnly(value === true)} />In-stock products only</Label>
```

## Radio group

Use for exactly one choice from a short visible set. One 16px size, no variants. **Motion:** the persistent dot enters at scale **0.55 → 1** on **358ms `--spring-snappy`**, with a **140ms** fade. Deselection reverses from its current scale on quicker, overshoot-free **335ms `--spring-exit`** and an **80ms** leave fade. Focus/border **140ms**. Reduced motion retains **140ms in / 80ms out** fades, without dot scale. Radix handles roving focus and arrows. Name the group and each option.

```tsx
import { RadioGroup, RadioGroupItem } from "@sift-design/ui/radio-group";
import { Label } from "@sift-design/ui/label";
<RadioGroup aria-label="Delivery method" defaultValue="standard">
  <Label><RadioGroupItem value="standard" />Standard delivery</Label>
  <Label><RadioGroupItem value="collection" />Collect in store</Label>
</RadioGroup>
```

## Switch

Use for an immediate on/off setting, not a submit action. Default track 32×20px, thumb 16px, travel 12px; `sm` 26×16px, thumb 12px, travel 10px. No variants. Thumb travel and held stretch use a single **358ms `--spring-snappy` transform transition** (no restarting keyframes). While held, the thumb stretches horizontally to **1.12** and compresses vertically to **0.94**, anchored to its resting edge. Rapid toggles retarget from the currently rendered position. Track/focus **140ms**. Reduced motion makes thumb travel instant and retains track feedback. Label names the setting, not the present state; Radix exposes `aria-checked`.

```tsx
import { Switch } from "@sift-design/ui/switch";
import { Label } from "@sift-design/ui/label";
<Label><Switch checked={notifications} onCheckedChange={setNotifications} />Email notifications</Label>
```

## Slider

Use for approximate numeric settings; show its current value alongside it. Horizontal/vertical and one or multiple thumbs; no size variants. Visual thumb 16px, minimum interaction height 28px. **Motion:** only the focused, held thumb grows to **1.15** on **263ms `--spring-press`** and springs back on release or cancellation; other thumbs in a range stay still. Reduced motion removes scale. Dragging follows the pointer without a tween. Label each thumb (multi-value sliders should use `aria-label`/`aria-labelledby` per thumb with the `thumbLabels` string array), provide useful min/max/step, and allow arrow-key adjustment.

```tsx
import { Slider } from "@sift-design/ui/slider";
<Slider aria-label="Playback volume" min={0} max={100} step={5} value={volume} onValueChange={setVolume} />
<output>{volume[0]}%</output>
```

## Toggle

Use for a reversible choice such as pinning an item or showing extra details. Variants `default`, `outline`; sizes `sm` 28, `default` 32, `lg` 36px. Press/release scale **1 ↔ 0.97** on **263ms `--spring-press`**; color **140ms**. Reduced motion removes press scale. Radix exposes pressed state; icon-only toggles need names that do not change with state.

```tsx
import { Toggle } from "@sift-design/ui/toggle";
<Toggle variant="outline" pressed={showAnnotations} onPressedChange={setShowAnnotations}>Show annotations</Toggle>
```

## Toggle group

Use for a compact set of choices or independent filters. `type="single"` / `"multiple"`; variants `default`, `outline`; sizes inherit Toggle; `spacing` controls the gaps. Single selection moves with **`selectionSpring = { type: "spring", stiffness: 700, damping: 48, mass: 0.6 }`**, scoped to a `useId`-based `LayoutGroup`. A physical spring has no fixed duration; it is interruptible and resolves according to distance/velocity. The pressed option itself scales to **0.97** on **263ms `--spring-press`**, while selection movement retains its own spring. **Motion:** multiple selection keeps a persistent backing per option, fading in over **140ms** and out over **80ms** with the leave easing. Rapid changes reverse the current fade; independent choices never share a travelling highlight. Reduced motion disables shared layout movement: single selection changes instantly, while multiple selection retains its short fades. Color feedback remains **140ms**. Radix handles arrow-key focus; name the group and preserve its single/multiple value shape.

```tsx
import { ToggleGroup, ToggleGroupItem } from "@sift-design/ui/toggle-group";
<ToggleGroup type="single" defaultValue="all" aria-label="Product availability">
  <ToggleGroupItem value="all">All products</ToggleGroupItem>
  <ToggleGroupItem value="in-stock">In stock</ToggleGroupItem>
  <ToggleGroupItem value="preorder">Preorder</ToggleGroupItem>
</ToggleGroup>
```

## Tabs

Use when switching between related content panels, not filtering the same list. `TabsList` variants `default` (moving filled highlight), `line` (moving underline). 32px list height; horizontal/vertical orientations. **Motion:** the indicator uses the exact **700 / 48 / 0.6 selectionSpring** above, independently scoped per Tabs instance. Panels enter with **spring.smooth** (visualDuration **0.28**, bounce **0**) over **±6px → 0**, with a separate **140ms linear** opacity fade; exit moves **0 → ∓4px** with the quicker, overshoot-free **spring.exit** (visualDuration **0.16**, bounce **0**) and **80ms** leave fade. Pressed triggers scale to **0.97** on **263ms `--spring-press`**. Direction follows trigger order; panels overlap during their brief cross-fade, with no wait. Reduced motion removes shared-layout movement and panel movement, keeping the **140/80ms** panel fades. Radix retains tab/panel relationships, activation mode, disabled tabs and keyboard navigation. Avoid nesting a tab panel in a second tab panel without a clear name.

```tsx
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@sift-design/ui/tabs";
<Tabs defaultValue="description">
  <TabsList aria-label="Product details"><TabsTrigger value="description">Description</TabsTrigger><TabsTrigger value="delivery">Delivery</TabsTrigger></TabsList>
  <TabsContent value="description">Linen tablecloth, 140 × 200 cm.</TabsContent>
  <TabsContent value="delivery">Choose delivery or store collection at checkout.</TabsContent>
</Tabs>
```

## Segmented control

**When:** pick one of two to five views or settings, such as list, grid or board, and show the choice at once. Use Tabs when each choice has its own panel. Use a radio group when the options need descriptions.

**Structure:** `SegmentedControl` → `SegmentedControlIndicator` → `SegmentedControlItem` for each option. It is built on the [ui-sdk](../../../docs/ui-sdk.md) segmented control, so install `@ui-sdk/react` and `@ui-sdk/core` before you copy it. The track and item sizes match `TabsList`: **32px** high, a 2px inset, 13px medium labels. Items take an optional Tabler icon at 16px. `orientation="vertical"` stacks the items.

**Props:** the ui-sdk props: `value`, `defaultValue`, `onValueChange(value, details)`, `disabled`, `readOnly`, `required`, `name`, `form`, `loop`, `orientation` and `controller`. Each item takes `value` and `disabled`. `createSegmentedControlController()` is re-exported.

**Motion:** ui-sdk measures the checked item into `--segmented-control-indicator-left`, `-top`, `-width` and `-height`. The indicator moves to that box on **`--spring-smooth`** (538ms CSS curve, no overshoot). A second choice during the move redirects the indicator from where it is. The first placement after load does not move. A pressed item scales to **0.97** on **`--spring-press`**, like a tab.

**Reduced motion:** the indicator moves to the choice at once. Items do not scale.

**Accessibility:** ui-sdk renders a `radiogroup` with one tab stop. Arrow keys move the choice, and Home and End jump to the first and last item. Name the group with `aria-label` or `aria-labelledby`. An icon-only item needs `aria-label`.

**Changes from upstream:** the Sift classes and the indicator motion are new. The parts, props and keyboard behavior are the ui-sdk ones.

```tsx
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from "@sift-design/ui/segmented-control";
<SegmentedControl aria-label="Show seed trays as" value={view} onValueChange={setView}>
  <SegmentedControlIndicator />
  <SegmentedControlItem value="list">List</SegmentedControlItem>
  <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
</SegmentedControl>
```

Upstream reference: [ui-sdk Segmented Control](https://ui-sdk.dev/docs/react/components/segmented-control).

## Label

Use with any input that does not already receive a label through Form or Field. 13px medium; no variants or size options. No independent animation; disabled text stays legible. `htmlFor` must match the actual control ID, or wrap a single labelable control.

```tsx
import { Label } from "@sift-design/ui/label";
import { Input } from "@sift-design/ui/input";
<Label htmlFor="display-name">Display name</Label><Input id="display-name" />
```

## Field

Use to structure a control, label, help and error; `FieldSet` / `FieldLegend` group related inputs. Orientations `vertical`, `horizontal`, `responsive`; legend variants `legend`, `label`. Labels 13px, descriptions/errors 12.5px. **Motion:** errors reveal with **−4px → 0** movement on **358ms `--spring-snappy`**, with a separate **140ms linear** opacity fade. Only transform and opacity animate; the message is not clipped and does not change its layout height over time; surrounding content moves into place immediately. Reduced motion: **140ms linear fade**. `FieldError` has alert semantics; connect its ID using `aria-describedby` on the input and set `aria-invalid`. Do not nest multiple controls under one label.

```tsx
import { Field, FieldLabel, FieldDescription, FieldError } from "@sift-design/ui/field";
import { Input } from "@sift-design/ui/input";
<Field data-invalid={!!error}>
  <FieldLabel htmlFor="email">Email address</FieldLabel>
  <Input id="email" type="email" autoComplete="email" aria-invalid={!!error} aria-describedby={`email-help${error ? " email-error" : ""}`} />
  <FieldDescription id="email-help">Booking confirmations will go to this address.</FieldDescription>
  {error && <FieldError id="email-error">{error}</FieldError>}
</Field>
```

## Form

Use for React Hook Form context and automatically connected control/description/message IDs. `Form` is a provider, not an HTML form: supply a real `<form>` and a submit handler. No visual variants/sizes; compose Field/Input/Button. **Motion:** messages use the same **358ms `--spring-snappy` −4px drift plus 140ms linear fade**, without clipping; reduced motion keeps only the **140ms linear fade**. Composed inputs, textareas and selects retain the shared **140ms** focus and invalid-state feedback even when the form supplies its own slot marker. `FormControl` sets invalid semantics and description IDs; `FormMessage` renders validation, not fabricated example errors. Use Zod through `zodResolver`, and provide descriptions when using `FormDescription` IDs.

This booking example delegates submission to the application's `onBook` handler. Its name field and validation are illustrative; use the product's own fields, rules, and persistence.

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from "@sift-design/ui/form";
import { Field } from "@sift-design/ui/field";
import { Input } from "@sift-design/ui/input";
import { Button } from "@sift-design/ui/button";
const schema = z.object({ name: z.string().trim().min(1, "Enter the name for this booking.") });
type Booking = z.infer<typeof schema>;
function BookingForm({ onBook }: { onBook: (booking: Booking) => Promise<void> }) {
  const form = useForm<Booking>({ resolver: zodResolver(schema), defaultValues: { name: "" } });
  return <Form {...form}><form noValidate onSubmit={form.handleSubmit(async booking => {
    try { await onBook(booking); }
    catch { form.setError("root", { message: "The booking could not be confirmed. Try again." }); }
  })}>
    <FormField control={form.control} name="name" render={({ field }) => <FormItem><Field>
      <FormLabel>Name on booking</FormLabel><FormControl><Input autoComplete="name" {...field} /></FormControl>
      <FormDescription>Use the name you will give at reception.</FormDescription><FormMessage />
    </Field></FormItem>} />
    {form.formState.errors.root && <p role="alert">{form.formState.errors.root.message}</p>}
    <Button type="submit" loading={form.formState.isSubmitting}>Confirm booking</Button>
  </form></Form>;
}
```

## Questionnaire

**When:** ask one or more questions, one at a time, before work continues. Use it when an agent needs a choice, several choices, a written answer or a skip. Use Form when the person should see and edit every field at once.

**Structure:** `Questionnaire` (a `form`) → `QuestionnaireProgress`, one `QuestionnaireItem` per question, and `QuestionnaireActions`. An item (a `fieldset`) holds `QuestionnaireTitle` (its `legend`), an optional `QuestionnaireDescription`, `QuestionnaireChoices` → `QuestionnaireChoice` (with an optional `QuestionnaireChoiceDescription`) and an optional `QuestionnaireInput`, then `QuestionnaireError`. `QuestionnaireActions` holds `QuestionnairePrevious`, `QuestionnaireSkip`, `QuestionnaireNext` and `QuestionnaireSubmit`. It is built on the headless `@shadcn/react/questionnaire` primitive, so install `@shadcn/react` before you copy it. To compose it with Card or Dialog, render the title and description through `render={<CardTitle />}` or `render={<DialogTitle />}`, and label the item with `aria-labelledby`.

**Look:** a choice is a 40px row with an 8px radius, a `--control-line` border and a 16px mark: a circle for one answer, a 4px square for several. A selected row gets an accent border and a light accent wash, and its mark fills with the accent and shows a check. Rows sit 8px apart. The freeform input matches the rows. The title is 14px semibold, the description 13px muted. Progress shows `2 of 4` in 12px mono with tabular figures. Navigation uses the kit buttons at 32px: an outline Previous on the left, an outline Skip and a filled Next or Submit on the right. With `shortcuts`, each row shows its key in a small mono key cap.

**Props:** the primitive props. On the root: `items` (question definitions with `name`, `required`, `disabled` and `choices`), `defaultItem`, `item` and `onItemChange` for controlled navigation, `shortcuts` (`"letters"` or `"numbers"`), `onSubmit` and `onReset`. Give `items` the `choices` too, or the shortcuts have no keys. On an item: `name`, `required`, `multiple`, `disabled` (a conditional question that does not apply), `invalid` and `onStatusChange`. On a choice: `value`, `checked`, `defaultChecked`, `disabled` and `onChange`. `QuestionnaireInput` takes the input props and `type`. `QuestionnaireError` shows its own text or the default message. The four navigation parts also take the kit Button `size` and `variant`. Parts with a `render` prop can render another element, and `QuestionnaireProgress` passes its state (`current`, `total`, `first`, `last`) to a `render` function for a custom indicator.

**Motion:** the primitive keeps every question mounted and hides the inactive ones. When the question changes, the new one slides in 12px from the side it comes from on **spring.smooth** (538ms CSS curve, no overshoot). It fades in over **140ms** after a **60ms** delay, so the two questions do not read as one. The old question stays on screen for its exit: it is pinned over the slot, moves 8px the other way on **spring.exit** (335ms curve) and fades out over **80ms** on `--ease-leave`. The slot height moves from the old question to the new one, so the actions below never jump: taller on the smooth spring, shorter on the exit spring. A validation message moves the slot the same way while it drops in 4px on **spring.snappy**. Every part is a CSS transition, so Next and then Previous during the motion turns both questions around from where they are. A selected mark fills over 140ms while its check scales from 0.55 and draws in on spring.snappy, as in the kit checkbox. Navigation buttons that appear after the first move fade in over 140ms. Nothing moves on first load.

**Reduced motion:** the old question goes at once and the new one fades in over 140ms. There is no travel, no height motion and no scale. The slot changes height at once, so a fading old question would overlap the actions. The check appears with a fade.

**Accessibility:** each question is a `fieldset` named by its `legend`. The description and an active error are linked to the item. Invalid items and their answers set `aria-invalid`, and the error is an alert. Choices are native radio buttons or checkboxes with one tab stop per group. After Next or Previous, focus moves to the new question, so a screen reader reads its title. From there, the arrow keys move to the answers. Enter on an answer goes on, and Command or Control with Enter goes on from anywhere. Outside a text field or radio group, the left and right arrow keys move between questions. Inactive questions and actions are hidden and inert. Progress is a named progress bar: it shows `2 of 4` and reads "Question 2 of 4". Answers stay when the person goes back. Give `QuestionnaireInput` a name with a visible label or `aria-label`. A placeholder is not a label.

**Changes from upstream:**

- Options are kit choice rows: 8px radius, `--control-line` border, an accent border and wash, and an accent mark with a check.
- Progress shows the short `2 of 4` in mono. The full text stays for screen readers.
- Questions change with a direction-aware slide and fade, a shorter exit and a moving slot height. Upstream has no exit and the actions jump.
- A validation message does not mark every row red. It shows once, below the answers.
- Navigation buttons use the kit button sizes and press feedback. Upstream raises them to 44px on small screens.

```tsx
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
} from "@sift-design/ui/questionnaire";

const items = [
  { name: "size", required: true, choices: [{ value: "9 cm" }, { value: "12 cm" }] },
  { name: "note" },
];

<Questionnaire items={items} defaultItem="size" shortcuts="numbers" onSubmit={sendAnswers}>
  <QuestionnaireProgress />
  <QuestionnaireItem name="size" required>
    <QuestionnaireTitle>Which pot size should I reorder?</QuestionnaireTitle>
    <QuestionnaireChoices>
      <QuestionnaireChoice value="9 cm">9 cm</QuestionnaireChoice>
      <QuestionnaireChoice value="12 cm">12 cm</QuestionnaireChoice>
    </QuestionnaireChoices>
    <QuestionnaireError />
  </QuestionnaireItem>
  <QuestionnaireItem name="note">
    <QuestionnaireTitle>Anything to tell the supplier?</QuestionnaireTitle>
    <QuestionnaireDescription>Optional. Skip this if there is nothing to add.</QuestionnaireDescription>
    <QuestionnaireChoices>
      <QuestionnaireInput aria-label="Note for the supplier" />
    </QuestionnaireChoices>
    <QuestionnaireError />
  </QuestionnaireItem>
  <QuestionnaireActions>
    <QuestionnairePrevious />
    <QuestionnaireSkip />
    <QuestionnaireNext />
    <QuestionnaireSubmit>Send answers</QuestionnaireSubmit>
  </QuestionnaireActions>
</Questionnaire>;
```

Upstream reference: [shadcn/ui Questionnaire](https://ui.shadcn.com/docs/components/radix/questionnaire).

## Calendar

Use for date and date-range selection. Retains DayPicker’s single/multiple/range modes, controlled month/selection, dropdown captions, disabled dates, locale and custom components. Navigation `buttonVariant` defaults `ghost`; cells 32px. **Motion:** month animation is on by default (`animate={false}` opts out): incoming month **538ms `--spring-smooth`**, **±14px → 0** and separate **140ms linear** fade; outgoing month **335ms `--spring-exit`**, **0 → ∓14px** without overshoot and a separate **80ms** leave fade. Both reading directions mirror travel. Caption enters **140ms linear** and exits with an **80ms** leave fade. Reduced motion uses only those **140ms in / 80ms out** fades. DayPicker manages keyboard navigation and focus across months. Use local civil dates, not UTC parsing that shifts a day; label the calendar and surface its chosen date in nearby text.

```tsx
import { useState } from "react";
import { Calendar } from "@sift-design/ui/calendar";
function ArrivalDate() {
  const [date, setDate] = useState<Date | undefined>(new Date(2026, 10, 10));
  return <Calendar mode="single" selected={date} onSelect={setDate} defaultMonth={new Date(2026, 10, 1)} aria-label="Arrival date" />;
}
```

## Kbd

Use to describe real keyboard interactions. `Kbd` for a key, `KbdGroup` for a chord; 20px tall, IBM Plex Mono, no variants. Static by design, including reduced motion. A keycap is not an interactive button and must not imply a shortcut the application has not implemented.

```tsx
import { Kbd, KbdGroup } from "@sift-design/ui/kbd";
<span>Go back <KbdGroup><Kbd>Shift</Kbd><Kbd>Tab</Kbd></KbdGroup></span>
```

## Live examples and verification

`specimen/src/sections/Controls.tsx` is the live reference, at `?section=controls`. Its optional greenhouse task form includes title, area, priority and due date; empty submission renders schema messages, and valid submission writes an actual local draft. This demonstrates validation and submission, not a required form or storage model. Run `node scripts/capture.mjs specimen --shots shots/controls.mjs --axe` from the repo root for whole-section light/dark stills, group close-ups, a 390px invalid form, focus/hover captures, saved-form confirmation, and selection/switch/check/press/calendar filmstrips in both themes plus reduced-motion tabs.

Real-time motion recordings are `controls-motion-{button,switch,segmented,tabs,slider,checkbox}.webp`, plus matching `-mobile.webp` versions at 390px. The switch, segmented control, tabs and checks include rapid reversal, not only settled endpoints. The slider recording demonstrates direct pointer tracking, spring feedback while held, reversal and release. Filmstrips sample **0, 60, 140, 280, 480ms**; reduced-motion tabs retain their fade-only strip.
