"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Problem } from "@/content/types";
import { stageLink } from "@/components/stage-link";
import { useStory } from "@/components/story-store";
import {
  EASE,
  PROBLEM_IN_DURATION,
  PROBLEM_IN_RISE_PX,
  PROBLEM_OUT_DURATION,
  PROBLEM_ROTATION_MS,
  PROBLEM_ROTATION_STAGE,
  UNDERLINE_DURATION,
} from "@/lib/motion";

/**
 * `rest` is how every description not showing sits (hidden by the attribute, so
 * it reads normally without JavaScript). `out` fades the showing one before the
 * swap; `in` brings the new one up. Keyframes on `in` make it start from 0 every
 * time it is shown, while `initial={false}` skips them on the first render.
 */
const description: Variants = {
  rest: { opacity: 1, y: 0, transition: { duration: 0 } },
  out: { opacity: 0, transition: { duration: PROBLEM_OUT_DURATION } },
  in: {
    opacity: [0, 1],
    y: [PROBLEM_IN_RISE_PX, 0],
    transition: { duration: PROBLEM_IN_DURATION, ease: EASE },
  },
};

export function ProblemPicker({ problems }: { problems: readonly Problem[] }) {
  /** The problem whose button is pressed. */
  const [chosen, setChosen] = useState(0);
  /** The description on screen. It follows `chosen` once the old one has faded out. */
  const [shown, setShown] = useState(0);
  const [picked, setPicked] = useState(false);
  const reduced = useReducedMotion() === true;
  const onScreen = useStory(
    (state) =>
      state.s > PROBLEM_ROTATION_STAGE.min &&
      state.s < PROBLEM_ROTATION_STAGE.max,
  );

  useEffect(() => {
    if (!onScreen || picked || reduced) return;
    const timer = setInterval(
      () => setChosen((index) => (index + 1) % problems.length),
      PROBLEM_ROTATION_MS,
    );
    return () => clearInterval(timer);
  }, [onScreen, picked, reduced, problems.length]);

  // One effect for both triggers, so a change of either sends one sketch.
  // Leaving the scene only updates what was last seen.
  const seen = useRef({ chosen: 0, onScreen: false });
  useEffect(() => {
    const before = seen.current;
    seen.current = { chosen, onScreen };
    if (chosen !== before.chosen || (onScreen && !before.onScreen)) {
      stageLink.sketch(chosen);
    }
  }, [chosen, onScreen]);

  return (
    <>
      <ul className="picks">
        {problems.map((problem, index) => (
          <li key={problem.id}>
            <button
              type="button"
              aria-pressed={index === chosen}
              onClick={() => {
                setPicked(true);
                // Choosing the same problem changes no state, so ask here.
                if (index === chosen) stageLink.sketch(index);
                setChosen(index);
              }}
            >
              {problem.title}
              {index === chosen && (
                <motion.i
                  layoutId="pick"
                  transition={{ duration: UNDERLINE_DURATION, ease: EASE }}
                />
              )}
            </button>
          </li>
        ))}
      </ul>
      {/* All descriptions stay in the HTML so they can be read without JavaScript. */}
      {/* Announce only what the visitor chose, not every automatic rotation. */}
      <div aria-live={picked ? "polite" : "off"}>
        {problems.map((problem, index) => (
          <motion.p
            className="what"
            key={problem.id}
            hidden={index !== shown}
            variants={description}
            initial={false}
            animate={index !== shown ? "rest" : index === chosen ? "in" : "out"}
            onAnimationComplete={(definition) => {
              if (definition === "out") setShown(chosen);
            }}
          >
            {problem.text} <strong>Built by {problem.builtBy}.</strong>
          </motion.p>
        ))}
      </div>
    </>
  );
}
