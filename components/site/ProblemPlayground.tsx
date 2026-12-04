"use client";

import { ArrowRight, Check, CircleDot } from "lucide-react";
import { useRef, useState } from "react";
import { problemStates as fileProblemStates } from "@/content/site";
import type { PublicSettings } from "@/lib/server/content/public";

export function ProblemPlayground({ problemStates = fileProblemStates }: { problemStates?: PublicSettings["problemStates"] }) {
  const [selectedId, setSelectedId] = useState(problemStates[0].id);
  const selected = problemStates.find((problem) => problem.id === selectedId) ?? problemStates[0];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Tabs pattern (ARIA): arrow keys move between tabs, Home/End jump to
  // the ends. Tabbing alone already reaches every chip; the arrows are
  // the part the tabs pattern promises and was missing.
  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % problemStates.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + problemStates.length) % problemStates.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = problemStates.length - 1;
    if (next === null) return;
    event.preventDefault();
    setSelectedId(problemStates[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="problem-playground">
      <div className="problem-options" role="tablist" aria-label="Choose a problem to explore">
        {problemStates.map((problem, index) => {
          const active = problem.id === selected.id;
          return (
            <button
              className={`problem-chip ${active ? "is-active" : ""}`}
              key={problem.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="problem-response"
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              onClick={() => setSelectedId(problem.id)}
            >
              <CircleDot aria-hidden="true" size={14} />
              {problem.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="problem-response" id="problem-response" role="tabpanel" tabIndex={0}>
        <div className="response-kicker">
          <span className="eyebrow">A useful place to start</span>
          <span className="response-state"><Check aria-hidden="true" size={14} /> Selected</span>
        </div>
        <h3>{selected.label}</h3>
        <p className="response-diagnosis">{selected.diagnosis}</p>
        <div className="response-next">
          <div>
            <span className="eyebrow">Recommendation</span>
            <p>{selected.recommendation}</p>
          </div>
          <div>
            <span className="eyebrow">Next step</span>
            <p>{selected.nextStep}</p>
          </div>
        </div>
        <a className="inline-link" href="#contact">
          Talk through the problem <ArrowRight aria-hidden="true" size={16} />
        </a>
      </div>
    </div>
  );
}
