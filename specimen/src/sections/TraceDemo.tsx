import { useState } from "react";
import {
  IconAlertTriangle,
  IconBrain,
  IconCircle,
  IconCircleCheck,
  IconDroplet,
  IconFileText,
  IconSearch,
  IconTerminal2,
} from "@tabler/icons-react";
import { Button } from "@sift-design/ui/button";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@sift-design/ui/trace";

type Phase = "running" | "done";

/** The steps the Larkspur assistant takes to explain why bench 4 dried out. */
export function TraceDemo() {
  const [phase, setPhase] = useState<Phase>("running");
  const running = phase === "running";
  return (
    <div className="flex w-full flex-col gap-4">
      <Trace aria-label="Steps the assistant took">
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <IconBrain />
              </TraceIcon>
              <TraceTitle>Thought about bench 4</TraceTitle>
              <TraceDescription>6s</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            The pepper starts on bench 4 wilted overnight. The misting log and the soil-moisture probe should show when
            the water stopped.
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceCollapsible>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>
                <IconFileText />
              </TraceIcon>
              <TraceTitle>Read the misting log</TraceTitle>
              <TraceDescription>48 rows</TraceDescription>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              <TraceLine>
                <TraceIcon>
                  <IconDroplet />
                </TraceIcon>
                <TraceTitle>Zone 4 misted at 06:00 and 10:00</TraceTitle>
              </TraceLine>
              <TraceLine status="error">
                <TraceIcon>
                  <IconAlertTriangle />
                </TraceIcon>
                <TraceTitle>Zone 4 skipped the 14:00 cycle</TraceTitle>
              </TraceLine>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
        <TraceLine status={running ? "running" : undefined}>
          <TraceIcon>
            <IconTerminal2 />
          </TraceIcon>
          <TraceTitle>{running ? "Reading soil-moisture probe 3" : "Read soil-moisture probe 3"}</TraceTitle>
          {!running && <TraceDescription>21%</TraceDescription>}
        </TraceLine>
        <TraceLine status={running ? "pending" : undefined}>
          <TraceIcon>{running ? <IconCircle /> : <IconSearch />}</TraceIcon>
          <TraceTitle>{running ? "Check the valve schedule" : "Checked the valve schedule"}</TraceTitle>
        </TraceLine>
        {!running && (
          <TraceLine>
            <TraceIcon>
              <IconCircleCheck />
            </TraceIcon>
            <TraceTitle>Filed a task for John: replace the zone 4 valve</TraceTitle>
          </TraceLine>
        )}
      </Trace>
      <div aria-live="polite" className="sr-only">
        {running ? "The assistant is reading probe 3." : "The assistant finished and filed a task."}
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={!running} onClick={() => setPhase("done")}>
          Finish the run
        </Button>
        <Button size="sm" variant="ghost" disabled={running} onClick={() => setPhase("running")}>
          Show the run in progress
        </Button>
      </div>
    </div>
  );
}
