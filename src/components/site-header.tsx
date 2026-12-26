"use client";

import { RainButton } from "@/components/rain-button";
import { useStory } from "@/components/story-store";
import { site } from "@/content/site";
import { DAY_STAGE, WORDMARK_STAGE } from "@/lib/motion";

const wordmarkShown = ({ s }: { s: number }) =>
  s > WORDMARK_STAGE.min && s < WORDMARK_STAGE.max;

const isDay = ({ s }: { s: number }) => s > DAY_STAGE;

export function SiteHeader() {
  const shown = useStory(wordmarkShown);
  const day = useStory(isDay);
  return (
    <header data-day={day ? "" : undefined}>
      <a
        className="word"
        href="#top"
        aria-label={`${site.name}, back to the top`}
        data-shown={shown ? "" : undefined}
      >
        {site.name}
      </a>
      {/* StoryScroll writes the story's time here. */}
      <span className="time" aria-hidden="true" />
      <nav aria-label="Main">
        <a href="#team">Team</a>
        <a href="#work">Work</a>
        <a href="#contact">Contact</a>
        <RainButton />
      </nav>
    </header>
  );
}
