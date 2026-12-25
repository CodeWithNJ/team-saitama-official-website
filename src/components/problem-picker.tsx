"use client";

import { useState } from "react";
import type { Problem } from "@/content/types";

export function ProblemPicker({ problems }: { problems: readonly Problem[] }) {
  const [chosen, setChosen] = useState(0);

  return (
    <>
      <ul className="picks">
        {problems.map((problem, index) => (
          <li key={problem.id}>
            <button
              type="button"
              aria-pressed={index === chosen}
              onClick={() => setChosen(index)}
            >
              {problem.title}
              {index === chosen && <i />}
            </button>
          </li>
        ))}
      </ul>
      {/* All descriptions stay in the HTML so they can be read without JavaScript. */}
      <div aria-live="polite">
        {problems.map((problem, index) => (
          <p className="what" key={problem.id} hidden={index !== chosen}>
            {problem.text} <strong>Built by {problem.builtBy}.</strong>
          </p>
        ))}
      </div>
    </>
  );
}
