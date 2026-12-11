import { useState } from "react";
import { IconFileMinus, IconFilePencil, IconFilePlus } from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import { Badge } from "@sift-design/ui/badge";
import { FileTree, FileTreeFile, FileTreeFolder, FileTreeIcon, FileTreeName } from "@sift-design/ui/ai/file-tree";
import { SchemaDisplay } from "@sift-design/ui/ai/schema-display";
import {
  EnvironmentVariable,
  EnvironmentVariableCopyButton,
  EnvironmentVariableGroup,
  EnvironmentVariableName,
  EnvironmentVariableRequired,
  EnvironmentVariableValue,
  EnvironmentVariables,
  EnvironmentVariablesContent,
  EnvironmentVariablesHeader,
  EnvironmentVariablesTitle,
  EnvironmentVariablesToggle,
} from "@sift-design/ui/ai/environment-variables";
import { SpecimenItem } from "../../frame";
import { CodeBlock } from "@sift-design/ui/ai/code-block";

/* The files John Smith's commit "Replace zone 4 valve schedule" changed, as a tree. */

type Status = "added" | "modified" | "deleted";
type Changed = { status: Status; additions: number; deletions: number; summary: string; lines?: string[] };
const changed: Record<string, Changed> = {
  "src/irrigation/zone-4-schedule.ts": {
    status: "modified",
    additions: 20,
    deletions: 8,
    summary: "One 12 minute slot at 06:32 replaces the two old slots. A rain delay retries at 16:00.",
    lines: [
      'import { addMinutes, isAfter } from "../time";',
      'import type { Slot, ZoneSchedule } from "./types";',
      "",
      "export const zone4: ZoneSchedule = {",
      "  zone: 4,",
      '  bed: "herbs",',
      '  valve: "valve-4b",',
      '  slots: [{ opensAt: "06:32", minutes: 12 }],',
      '  rainDelay: { afterMm: 6, retryAt: "16:00" },',
      "};",
      "",
      "/** When the valve closes after a slot. */",
      "export function nextCloseTime(slot: Slot) {",
      "  return addMinutes(slot.opensAt, slot.minutes);",
      "}",
    ],
  },
  "src/irrigation/valve-timing.ts": {
    status: "modified",
    additions: 6,
    deletions: 1,
    summary: "The valve cycle uses the new close time and retries after rain.",
    lines: [
      'import { nextCloseTime } from "./zone-4-schedule";',
      'import type { ZoneSchedule } from "./types";',
      "",
      "/** Valves on one line share the pump, so they open one at a time. */",
      "export const pumpLine = {",
      '  valves: ["valve-3", "valve-4b", "valve-5"],',
      "  minGapMinutes: 2,",
      "};",
      "",
      "/**",
      " * The next valve cycle for a zone. After rain, it opens again at the retry time.",
      " */",
      "export function planValveCycle(zone: ZoneSchedule) {",
      "  const slot = zone.slots[0];",
      "  const closesAt = nextCloseTime(slot);",
      "  if (zone.rainDelay) {",
      "    // After rain, try again at the retry time.",
      "    const retry = { ...slot, opensAt: zone.rainDelay.retryAt };",
      "    return { ...retry, closesAt: nextCloseTime(retry) };",
      "  }",
      "  return { ...slot, closesAt };",
      "}",
    ],
  },
  "tests/zone-4-schedule.test.ts": {
    status: "added",
    additions: 22,
    deletions: 0,
    summary: "Four tests for the new schedule. One fails when rain cancels the only slot.",
    lines: [
      'import { describe, expect, test } from "test-runner";',
      'import { nextCloseTime, zone4 } from "../src/irrigation/zone-4-schedule";',
      'import { planValveCycle } from "../src/irrigation/valve-timing";',
      "",
      'describe("zone 4 schedule", () => {',
      '  test("replaces the old zone 4 slots", () => {',
      '    expect(zone4.slots).toEqual([{ opensAt: "06:32", minutes: 12 }]);',
      "  });",
      "",
      '  test("skips watering after 6 mm of rain", () => {',
      "    expect(zone4.rainDelay?.afterMm).toBe(6);",
      "  });",
      "",
      '  test("closes valve 4 after a rain delay", () => {',
      "    const cycle = planValveCycle({ ...zone4, slots: [] });",
      '    expect(cycle.closesAt).toBe("16:12");',
      "  });",
      "",
      '  test("closes at 06:44", () => {',
      '    expect(nextCloseTime(zone4.slots[0])).toBe("06:44");',
      "  });",
      "});",
    ],
  },
  "config/zone-4-legacy.json": {
    status: "deleted",
    additions: 0,
    deletions: 3,
    summary: "The old twice-a-day slots for zone 4. Nothing reads this file now.",
  },
};
const folders = ["config", "src", "src/irrigation", "tests"];
const statusDetails = {
  added: { icon: IconFilePlus, label: "Added" },
  modified: { icon: IconFilePencil, label: "Edited" },
  deleted: { icon: IconFileMinus, label: "Deleted" },
};
const totals = Object.values(changed).reduce(
  (sum, file) => ({ additions: sum.additions + file.additions, deletions: sum.deletions + file.deletions }),
  { additions: 0, deletions: 0 },
);

/** Diff size as "+20 −8". A side with no lines is left out, so an added file reads "+22". */
function DiffSize({ additions, deletions }: { additions: number; deletions: number }) {
  const words = [additions > 0 && `${additions} additions`, deletions > 0 && `${deletions} deletions`];
  return (
    <span className="flex shrink-0 gap-1.5 font-mono text-xs text-muted-foreground tabular-nums">
      {additions > 0 && <span aria-hidden="true">+{additions}</span>}
      {deletions > 0 && <span aria-hidden="true">−{deletions}</span>}
      <span className="sr-only">, {words.filter(Boolean).join(", ")}</span>
    </span>
  );
}

function ChangedFile({ path }: { path: string }) {
  const file = changed[path];
  const { icon: Icon, label } = statusDetails[file.status];
  const name = path.split("/").at(-1)!;
  return (
    <FileTreeFile path={path} name={name}>
      <span aria-hidden="true" className="size-4 shrink-0" />
      <FileTreeIcon>
        <Icon />
      </FileTreeIcon>
      <FileTreeName className={file.status === "deleted" ? "text-muted-foreground" : undefined}>{name}</FileTreeName>
      <span className="sr-only">, {label.toLowerCase()}</span>
      <span className="ms-auto">
        <DiffSize additions={file.additions} deletions={file.deletions} />
      </span>
    </FileTreeFile>
  );
}

function FileTreeDemo() {
  const [selected, setSelected] = useState("src/irrigation/zone-4-schedule.ts");
  const [expanded, setExpanded] = useState(() => new Set(folders));
  const file = changed[selected];
  const details = statusDetails[file.status];
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="grid min-w-0 gap-5 md:grid-cols-[minmax(240px,0.8fr)_minmax(0,1.2fr)]">
        <div className="flex min-w-0 flex-col gap-2">
          <p className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted-foreground">
            Files changed in <span className="font-mono text-xs">3f9c2a7</span>
            <DiffSize additions={totals.additions} deletions={totals.deletions} />
          </p>
          <FileTree
            aria-label="Files changed in commit 3f9c2a7"
            expanded={expanded}
            onExpandedChange={setExpanded}
            selectedPath={selected}
            onSelect={(path) => {
              if (changed[path]) setSelected(path);
            }}
            className="self-stretch"
          >
            <FileTreeFolder path="config" name="config">
              <ChangedFile path="config/zone-4-legacy.json" />
            </FileTreeFolder>
            <FileTreeFolder path="src" name="src">
              <FileTreeFolder path="src/irrigation" name="irrigation">
                <ChangedFile path="src/irrigation/valve-timing.ts" />
                <ChangedFile path="src/irrigation/zone-4-schedule.ts" />
              </FileTreeFolder>
            </FileTreeFolder>
            <FileTreeFolder path="tests" name="tests">
              <ChangedFile path="tests/zone-4-schedule.test.ts" />
            </FileTreeFolder>
          </FileTree>
        </div>
        <div className="flex min-w-0 flex-col gap-3" aria-live="polite">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="min-w-0 font-mono text-[12.5px] break-all">{selected}</span>
            <Badge variant="outline" className="gap-1">
              <details.icon aria-hidden="true" className="size-3" />
              {details.label}
            </Badge>
            <DiffSize additions={file.additions} deletions={file.deletions} />
          </div>
          <p className="text-[13px] text-muted-foreground">{file.summary}</p>
          {file.lines ? (
            <CodeBlock
              code={file.lines.join("\n")}
              language={selected.endsWith(".json") ? "json" : "typescript"}
              showLineNumbers
            />
          ) : (
            <p className="text-[13px] text-muted-foreground">
              This commit deletes the file, so it has no new content to show.
            </p>
          )}
        </div>
      </div>
      <p className="text-[12.5px] text-muted-foreground">
        Use the arrow keys to move. Right opens a folder and Left closes it. Enter selects a file.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setExpanded(new Set(folders))}>
          Open all folders
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setExpanded(new Set())}>
          Close all folders
        </Button>
      </div>
    </div>
  );
}

const variables = [
  { name: "LARKSPUR_SENSOR_HUB_URL", value: "https://larkspur.example/sensor-hub", required: true },
  { name: "LARKSPUR_API_KEY", value: "larkspur_demo_key_not_a_real_secret", required: true },
  { name: "LARKSPUR_WORKSPACE", value: "fernbrook-greenhouse", required: false },
];
export default function FileTreeExamples() {
  const [endpoint, setEndpoint] = useState<"tasks" | "bench">("tasks");
  const [showValues, setShowValues] = useState(false);
  return (
    <>
      <SpecimenItem
        name="File tree"
        wide
        note="The files a change touched, as folders you can open. Folders open on the shared disclosure spring and the selection wash glides to the chosen file."
      >
        <FileTreeDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Schema display"
        wide
        note="Inspect an API endpoint before creating a request. Sections and nested properties expand with measured height motion."
      >
        <div className="w-full min-w-0 space-y-4">
          <div role="group" aria-label="Example endpoint" className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={endpoint === "tasks" ? "secondary" : "outline"}
              aria-pressed={endpoint === "tasks"}
              onClick={() => setEndpoint("tasks")}
            >
              Create task
            </Button>
            <Button
              size="sm"
              variant={endpoint === "bench" ? "secondary" : "outline"}
              aria-pressed={endpoint === "bench"}
              onClick={() => setEndpoint("bench")}
            >
              Read bench
            </Button>
          </div>
          {endpoint === "tasks" ? (
            <SchemaDisplay
              key="tasks"
              method="POST"
              path="/api/tasks"
              description="Create a task for a grower at Fernbrook Greenhouse."
              parameters={[
                {
                  name: "x-workspace-id",
                  type: "string",
                  location: "header",
                  required: true,
                  description: "The greenhouse workspace identifier.",
                },
              ]}
              requestBody={[
                {
                  name: "title",
                  type: "string",
                  required: true,
                  description: "For example, check moisture on propagation bench 4.",
                },
                {
                  name: "assignment",
                  type: "object",
                  required: true,
                  description: "The grower and bench for this task.",
                  properties: [
                    {
                      name: "assignedTo",
                      type: "string",
                      required: true,
                      description: "The identifier for John Smith.",
                    },
                    { name: "benchId", type: "string", required: true, description: "The bench that needs attention." },
                  ],
                },
              ]}
              responseBody={[
                {
                  name: "task",
                  type: "object",
                  properties: [
                    { name: "id", type: "string" },
                    { name: "status", type: '"open"', description: "The task is ready for a grower." },
                  ],
                },
              ]}
            />
          ) : (
            <SchemaDisplay
              key="bench"
              method="GET"
              path="/api/benches/{benchId}"
              description="Read the latest sensor conditions for a greenhouse bench."
              parameters={[
                {
                  name: "benchId",
                  type: "string",
                  location: "path",
                  required: true,
                  description: "For example, propagation-04.",
                },
                {
                  name: "includeSensors",
                  type: "boolean",
                  location: "query",
                  description: "Include the most recent sensor readings.",
                },
              ]}
              responseBody={[
                {
                  name: "bench",
                  type: "object",
                  properties: [
                    { name: "id", type: "string" },
                    { name: "name", type: "string" },
                    {
                      name: "sensors",
                      type: "array",
                      items: {
                        name: "sensor",
                        type: "object",
                        properties: [
                          { name: "kind", type: "string" },
                          { name: "value", type: "number" },
                          { name: "unit", type: "string" },
                        ],
                      },
                    },
                  ],
                },
              ]}
            />
          )}
          <p className="text-[12px] text-muted-foreground">Reference data only. These controls do not send requests.</p>
        </div>
      </SpecimenItem>
      <SpecimenItem
        name="Environment variables"
        wide
        note="Review connection settings without exposing values. Reveal and copy icons change with a short spring."
      >
        <div className="w-full min-w-0 space-y-3">
          <EnvironmentVariables showValues={showValues} onShowValuesChange={setShowValues}>
            <EnvironmentVariablesHeader>
              <EnvironmentVariablesTitle>Greenhouse connection</EnvironmentVariablesTitle>
              <EnvironmentVariablesToggle />
            </EnvironmentVariablesHeader>
            <EnvironmentVariablesContent>
              {variables.map((variable) => (
                <EnvironmentVariable key={variable.name} name={variable.name} value={variable.value}>
                  <div className="min-w-0 flex-1 space-y-2">
                    <EnvironmentVariableGroup className="flex-wrap">
                      <EnvironmentVariableName />
                      {variable.required && <EnvironmentVariableRequired />}
                    </EnvironmentVariableGroup>
                    <EnvironmentVariableValue />
                  </div>
                  <EnvironmentVariableCopyButton />
                </EnvironmentVariable>
              ))}
            </EnvironmentVariablesContent>
          </EnvironmentVariables>
          <p className="text-[12px] text-muted-foreground">
            All values are fictional. Copy keeps the full value, even when it is hidden.
          </p>
        </div>
      </SpecimenItem>
    </>
  );
}
