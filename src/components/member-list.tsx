"use client";

import { motion } from "motion/react";

import { scrollToMember } from "@/components/scroll-to-member";
import { useStory } from "@/components/story-store";
import { EASE, UNDERLINE_DURATION } from "@/lib/motion";
import { memberIndex } from "@/lib/story";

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
            onClick={() => scrollToMember(index)}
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
