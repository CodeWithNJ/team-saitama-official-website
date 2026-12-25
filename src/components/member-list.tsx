"use client";

import { motion } from "motion/react";
import type { MouseEvent } from "react";

import { useStory } from "@/components/story-store";
import { EASE, UNDERLINE_DURATION } from "@/lib/motion";
import { memberIndex, memberScrollTop } from "@/lib/story";

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Scrolls the page to member `index` of the team section around `button`. */
function scrollToMember(event: MouseEvent<HTMLButtonElement>, index: number) {
  const team = event.currentTarget.closest<HTMLElement>("#team");
  if (!team) return;
  const rect = team.getBoundingClientRect();
  window.scrollTo({
    top: memberScrollTop(
      index,
      { top: rect.top + window.scrollY, height: rect.height },
      window.innerHeight,
    ),
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  });
}

/**
 * The five short names under the team frame. It marks who is showing, and
 * choosing a name scrolls to that member. The underline slides between names
 * (no slide under reduced motion: Motion's "user" mode).
 */
export function MemberList({ names }: { names: readonly string[] }) {
  const current = useStory(memberIndex);

  return (
    <ol className="five">
      {names.map((name, index) => (
        <li key={name}>
          <button
            type="button"
            aria-current={current === index ? "true" : undefined}
            onClick={(event) => scrollToMember(event, index)}
          >
            {name}
            {current === index && (
              <motion.i
                layoutId="now"
                transition={{ duration: UNDERLINE_DURATION, ease: EASE }}
              />
            )}
          </button>
        </li>
      ))}
    </ol>
  );
}
