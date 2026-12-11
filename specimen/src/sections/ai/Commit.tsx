import { useId, useState } from "react";
import { IconChevronRight, IconPackage, IconRotateClockwise } from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import { CodeBlock, CodeBlockContent, CodeBlockLine } from "@sift-design/ui/code-block";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@sift-design/ui/sheet";
import { Switch } from "@sift-design/ui/switch";
import { TraceIcon } from "@sift-design/ui/trace";
import {
  Commit,
  CommitActions,
  CommitAuthor,
  CommitAuthorAvatar,
  CommitContent,
  CommitCopyButton,
  CommitFile,
  CommitFileAdditions,
  CommitFileChanges,
  CommitFileDeletions,
  CommitFileInfo,
  CommitFilePath,
  CommitFiles,
  CommitFileStatus,
  CommitHash,
  CommitHeader,
  CommitInfo,
  CommitMessage,
  CommitMetadata,
  CommitSeparator,
  CommitTimestamp,
} from "@sift-design/ui/ai/commit";
import {
  PackageInfo,
  PackageInfoChangeType,
  PackageInfoContent,
  PackageInfoDependencies,
  PackageInfoDependency,
  PackageInfoDescription,
  PackageInfoHeader,
  PackageInfoName,
  PackageInfoVersion,
} from "@sift-design/ui/ai/package-info";
import { SpecimenItem } from "../../frame";

/* John Smith's commit: the zone 4 valve schedule. Each diff is complete, so the counts match it. */

const now = new Date("2026-12-11T12:00:00Z");
const committedAt = new Date("2026-12-11T08:40:00Z");
const hash = "3f9c2a7e81b04d6c95a2f7b13e08d4c61a5b9f20";
type Status = "added" | "modified" | "deleted";
type FileChange = { path: string; status: Status; hunk: string; diff: string[] };
const files: FileChange[] = [
  {
    path: "src/irrigation/zone-4-schedule.ts",
    status: "modified",
    hunk: "@@ -1,14 +1,26 @@",
    diff: [
      '-import { addMinutes } from "../time";',
      '+import { addMinutes, isAfter } from "../time";',
      ' import type { Slot, ZoneSchedule } from "./types";',
      " ",
      " export const zone4: ZoneSchedule = {",
      "   zone: 4,",
      '   bed: "herbs",',
      '-  valve: "valve-4",',
      "-  slots: [",
      '-    { opensAt: "06:20", minutes: 10 },',
      '-    { opensAt: "14:00", minutes: 8 },',
      "-  ],",
      "-  // Runs twice a day since the old valve leaked.",
      '-  notes: "legacy",',
      '+  valve: "valve-4b",',
      '+  slots: [{ opensAt: "06:32", minutes: 12 }],',
      '+  rainDelay: { afterMm: 6, retryAt: "16:00" },',
      " };",
      "+",
      "+/** When the valve closes after a slot. */",
      "+export function nextCloseTime(slot: Slot) {",
      "+  return addMinutes(slot.opensAt, slot.minutes);",
      "+}",
      "+",
      "+/** True when two slots would open valves at once. */",
      "+export function overlaps(a: Slot, b: Slot) {",
      "+  return isAfter(nextCloseTime(a), b.opensAt);",
      "+}",
      "+",
      "+export const zone4Valve = {",
      '+  id: "valve-4b",',
      "+  flowLitresPerMinute: 18,",
      "+  pressureBar: 2.1,",
      "+};",
    ],
  },
  {
    path: "src/irrigation/valve-timing.ts",
    status: "modified",
    hunk: "@@ -14,4 +14,9 @@ export function planValveCycle(zone: ZoneSchedule) {",
    diff: [
      "   const slot = zone.slots[0];",
      "-  const closesAt = addMinutes(slot.opensAt, slot.minutes);",
      "+  const closesAt = nextCloseTime(slot);",
      "+  if (zone.rainDelay) {",
      "+    // After rain, try again at the retry time.",
      "+    const retry = { ...slot, opensAt: zone.rainDelay.retryAt };",
      "+    return { ...retry, closesAt: nextCloseTime(retry) };",
      "+  }",
      "   return { ...slot, closesAt };",
      " }",
    ],
  },
  {
    path: "tests/zone-4-schedule.test.ts",
    status: "added",
    hunk: "@@ -0,0 +1,22 @@",
    diff: [
      '+import { describe, expect, test } from "test-runner";',
      '+import { nextCloseTime, zone4 } from "../src/irrigation/zone-4-schedule";',
      '+import { planValveCycle } from "../src/irrigation/valve-timing";',
      "+",
      '+describe("zone 4 schedule", () => {',
      '+  test("replaces the old zone 4 slots", () => {',
      '+    expect(zone4.slots).toEqual([{ opensAt: "06:32", minutes: 12 }]);',
      "+  });",
      "+",
      '+  test("skips watering after 6 mm of rain", () => {',
      "+    expect(zone4.rainDelay?.afterMm).toBe(6);",
      "+  });",
      "+",
      '+  test("closes valve 4 after a rain delay", () => {',
      "+    const cycle = planValveCycle({ ...zone4, slots: [] });",
      '+    expect(cycle.closesAt).toBe("16:12");',
      "+  });",
      "+",
      '+  test("closes at 06:44", () => {',
      '+    expect(nextCloseTime(zone4.slots[0])).toBe("06:44");',
      "+  });",
      "+});",
    ],
  },
  {
    path: "config/zone-4-legacy.json",
    status: "deleted",
    hunk: "@@ -1,3 +0,0 @@",
    diff: ["-{", '-  "zone4": ["06:20", "14:00"]', "-}"],
  },
];
const counted = files.map((file) => ({
  ...file,
  additions: file.diff.filter((line) => line.startsWith("+")).length,
  deletions: file.diff.filter((line) => line.startsWith("-")).length,
}));
const totals = {
  additions: counted.reduce((sum, file) => sum + file.additions, 0),
  deletions: counted.reduce((sum, file) => sum + file.deletions, 0),
};

function DiffLines({ hunk, diff }: { hunk: string; diff: string[] }) {
  return (
    <>
      <CodeBlockLine className="text-muted-foreground">{hunk}</CodeBlockLine>
      {diff.map((line, index) => (
        <CodeBlockLine
          key={index}
          variant={line.startsWith("+") ? "added" : line.startsWith("-") ? "removed" : "default"}
        >
          {line.slice(1)}
        </CodeBlockLine>
      ))}
    </>
  );
}

function CommitDemo() {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <Commit open={open} onOpenChange={setOpen}>
        <CommitHeader>
          <CommitAuthorAvatar initials="JS" />
          <CommitInfo>
            <CommitMessage>Replace zone 4 valve schedule</CommitMessage>
            <CommitMetadata>
              <CommitHash>{hash.slice(0, 7)}</CommitHash>
              <CommitSeparator />
              <CommitAuthor>John Smith</CommitAuthor>
              <CommitSeparator />
              <CommitTimestamp date={committedAt} now={now} />
              <CommitSeparator />
              <CommitFileChanges>
                <CommitFileAdditions count={totals.additions} />
                <CommitFileDeletions count={totals.deletions} />
              </CommitFileChanges>
            </CommitMetadata>
          </CommitInfo>
          <CommitActions>
            <CommitCopyButton hash={hash} />
          </CommitActions>
        </CommitHeader>
        <CommitContent>
          <p>
            Valve 4 now opens at <span className="font-mono text-[12.5px]">06:32</span> for{" "}
            <span className="font-mono text-[12.5px]">12</span> minutes, after zone 3 ends. The old{" "}
            <span className="font-mono text-[12.5px]">06:20</span> and{" "}
            <span className="font-mono text-[12.5px]">14:00</span> slots are gone.
          </p>
          <CommitFiles aria-label="Changed files">
            {counted.map((file) => (
              <Sheet key={file.path}>
                <SheetTrigger>
                  <CommitFile>
                    <CommitFileInfo>
                      <CommitFileStatus status={file.status} />
                      <CommitFilePath>{file.path}</CommitFilePath>
                    </CommitFileInfo>
                    <CommitFileChanges>
                      <CommitFileAdditions count={file.additions} />
                      <CommitFileDeletions count={file.deletions} />
                    </CommitFileChanges>
                    <TraceIcon>
                      <IconChevronRight />
                    </TraceIcon>
                  </CommitFile>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader className="border-b p-6 pr-12">
                    <SheetTitle className="font-mono text-[12.5px] break-all">{file.path}</SheetTitle>
                    <SheetDescription className="flex items-center gap-3">
                      <CommitFileStatus status={file.status} />
                      <CommitFileChanges>
                        <CommitFileAdditions count={file.additions} />
                        <CommitFileDeletions count={file.deletions} />
                      </CommitFileChanges>
                    </SheetDescription>
                  </SheetHeader>
                  <div className="min-h-0 flex-1 overflow-auto px-6 pb-6">
                    <CodeBlock size="sm">
                      <CodeBlockContent>
                        <DiffLines hunk={file.hunk} diff={file.diff} />
                      </CodeBlockContent>
                    </CodeBlock>
                  </div>
                </SheetContent>
              </Sheet>
            ))}
          </CommitFiles>
        </CommitContent>
      </Commit>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(!open)}>
          {open ? "Collapse the commit" : "Show the changed files"}
        </Button>
      </div>
    </div>
  );
}

const packages = [
  {
    name: "@larkspur/sensors",
    currentVersion: "2.8.1",
    newVersion: "3.0.0",
    changeType: "major",
    description: "Read soil moisture for each bench. The new version requires a probe identifier.",
    dependency: { name: "@larkspur/probe-types", version: "^2.0.0" },
  },
  {
    name: "bench-scheduler",
    currentVersion: "1.4.2",
    newVersion: "1.5.0",
    changeType: "minor",
    description: "Add separate misting schedules for seedlings and established plants.",
    dependency: { name: "greenhouse-clock", version: "^1.2.0" },
  },
  {
    name: "greenhouse-clock",
    currentVersion: "1.2.0",
    newVersion: "1.2.1",
    changeType: "patch",
    description: "Keep scheduled checks accurate when the greenhouse clock changes.",
  },
  {
    name: "bench-alerts",
    newVersion: "1.0.0",
    changeType: "added",
    description: "Notify growers when a bench needs a manual moisture check.",
  },
] as const;

function PackageDemo() {
  const id = useId();
  const [selected, setSelected] = useState<string[]>(["bench-scheduler", "greenhouse-clock"]);
  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-[14px] font-medium">
            <IconPackage aria-hidden="true" className="size-4 text-muted-foreground" />
            Larkspur app upgrade
          </p>
          <p className="text-[12px] text-muted-foreground">
            Choose package changes for the next release. This is a local preview.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setSelected([])} disabled={selected.length === 0}>
          <IconRotateClockwise aria-hidden="true" className="size-3.5" />
          Clear selection
        </Button>
      </div>
      <div className="space-y-3">
        {packages.map((pkg, index) => {
          const apply = selected.includes(pkg.name);
          const switchId = `${id}-${index}`;
          const dependency = "dependency" in pkg ? pkg.dependency : null;
          return (
            <PackageInfo key={pkg.name} {...pkg} data-apply={apply} className="package-demo-choice">
              <PackageInfoHeader>
                <PackageInfoName />
                <div className="flex items-center gap-3">
                  <PackageInfoChangeType />
                  <Switch
                    id={switchId}
                    aria-label={`Apply ${pkg.name}`}
                    checked={apply}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked ? [...current, pkg.name] : current.filter((name) => name !== pkg.name),
                      )
                    }
                  />
                </div>
              </PackageInfoHeader>
              <PackageInfoVersion />
              <PackageInfoDescription>{pkg.description}</PackageInfoDescription>
              {dependency && (
                <PackageInfoContent>
                  <PackageInfoDependencies>
                    <PackageInfoDependency {...dependency} />
                  </PackageInfoDependencies>
                </PackageInfoContent>
              )}
            </PackageInfo>
          );
        })}
      </div>
      <p role="status" className="text-[12px] text-muted-foreground">
        <span className="font-mono">{selected.length}</span> of <span className="font-mono">{packages.length}</span>{" "}
        package changes selected. No packages will be installed.
      </p>
    </div>
  );
}

export default function CommitExamples() {
  return (
    <>
      <SpecimenItem
        name="Commit"
        note="A commit the agent made, as one line that opens to its files. Open a file to read its diff in a sheet."
      >
        <CommitDemo />
      </SpecimenItem>
      <SpecimenItem
        name="Package info"
        note="Review version changes and dependencies. A chosen change takes the accent outline, and its switch slides on a spring."
      >
        <PackageDemo />
      </SpecimenItem>
    </>
  );
}
