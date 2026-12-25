"use client";

import { RevealHeading } from "@/components/reveal-heading";
import { useStory } from "@/components/story-store";
import { QUOTE_STAGE } from "@/lib/motion";

/** The contact quote. Under `.js` it fades in once the story passes `QUOTE_STAGE`. */
export function Quote({ lines, by }: { lines: readonly string[]; by: string }) {
  const on = useStory((state) => state.s > QUOTE_STAGE);

  return (
    <blockquote data-on={on ? "" : undefined}>
      <RevealHeading as="p" lines={lines} />
      <cite>{by}</cite>
    </blockquote>
  );
}
