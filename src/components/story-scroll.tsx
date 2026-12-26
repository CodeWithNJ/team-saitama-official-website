"use client";

import { useLayoutEffect } from "react";

import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { clockHours, formatClock } from "@/lib/clock";
import {
  readStory,
  roomFocus,
  SCENE_COUNT,
  type PerScene,
  type SceneRect,
} from "@/lib/story";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function sceneRects(scenes: readonly HTMLElement[]): PerScene<SceneRect> {
  const rect = (index: number): SceneRect => {
    const { top, bottom, height } = scenes[index].getBoundingClientRect();
    return { top, bottom, height };
  };
  return [rect(0), rect(1), rect(2), rect(3), rect(4), rect(5)];
}

/**
 * Reads the `.scene` rectangles on scroll and resize, fades each scene's text,
 * sets the header clock and publishes the story to `storyStore`. While the
 * canvas draws, the clock comes from its frames instead: they carry the time
 * drawn on the desk clock, so the two always agree. It writes the DOM directly,
 * so nothing re-renders per frame. Renders nothing.
 */
export function StoryScroll() {
  useLayoutEffect(() => {
    const scenes = [...document.querySelectorAll<HTMLElement>(".scene")];
    if (scenes.length !== SCENE_COUNT) return;
    const holds = scenes.map((scene) =>
      scene.querySelector<HTMLElement>(":scope > .hold"),
    );
    const clock = document.querySelector<HTMLElement>("header .time");
    const motion =
      typeof window.matchMedia === "function"
        ? window.matchMedia(REDUCED_MOTION)
        : null;

    const setClock = (label: string) => {
      if (clock && clock.textContent !== label) clock.textContent = label;
    };

    const update = () => {
      const state = readStory(sceneRects(scenes), window.innerHeight);
      holds.forEach((hold, index) => {
        if (!hold) return;
        const fade = state.fade[index];
        hold.style.opacity = String(fade);
        hold.style.visibility = fade ? "" : "hidden";
      });
      if (!stageLink.drawing()) {
        const s = motion?.matches ? Math.round(state.s) : state.s;
        setClock(formatClock(clockHours(s, roomFocus(state.q[1]))).label);
      }
      storyStore.set(state);
    };

    update();
    const unsubscribe = stageLink.subscribe((frame) =>
      setClock(frame.clock.label),
    );
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    motion?.addEventListener("change", update);
    return () => {
      unsubscribe();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      motion?.removeEventListener("change", update);
    };
  }, []);

  return null;
}
