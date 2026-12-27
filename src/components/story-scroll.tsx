"use client";

import { useLayoutEffect } from "react";

import { scrollToMember } from "@/components/scroll-to-member";
import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { clockHours, formatClock } from "@/lib/clock";
import {
  memberIndex,
  readStory,
  roomFocus,
  SCENE_COUNT,
  type PerScene,
  type SceneRect,
} from "@/lib/story";

/** Without `scrollend`, as in older Safari, the page is at rest after this long with no scroll. */
const REST_MS = 400;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function sceneRects(scenes: readonly HTMLElement[]): PerScene<SceneRect> {
  const rect = (index: number): SceneRect => {
    const { top, bottom, height } = scenes[index].getBoundingClientRect();
    return { top, bottom, height };
  };
  return [rect(0), rect(1), rect(2), rect(3), rect(4), rect(5)];
}

/** Which member's article holds `target`, or -1 for anything else. */
function memberOf(hold: HTMLElement, target: HTMLElement): number {
  const article = target.closest("article");
  return article ? [...hold.querySelectorAll("article")].indexOf(article) : -1;
}

/**
 * Reads the `.scene` rectangles on scroll and resize, fades each scene's text,
 * sets the header clock and publishes the story to `storyStore`. While the
 * canvas draws, the clock comes from its frames instead: they carry the time
 * drawn on the desk clock, so the two always agree. It writes the DOM directly,
 * so nothing re-renders per frame. Renders nothing.
 *
 * Text that has faded out is marked `data-gone`, not hidden, so screen readers
 * and the keyboard still reach it. When focus lands on something that can't be
 * seen, a passed scene or a member not on show, the page scrolls to it.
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
        hold.toggleAttribute("data-gone", fade === 0);
      });
      if (!stageLink.drawing()) {
        const s = motion?.matches ? Math.round(state.s) : state.s;
        setClock(formatClock(clockHours(s, roomFocus(state.q[1]))).label);
      }
      storyStore.set(state);
    };

    /** The frame that scrolls to what took focus. */
    let pending = 0;
    /** True while the page is still on its way to a member. */
    let travelling = false;
    let rest: ReturnType<typeof setTimeout> | undefined;
    const arrive = () => {
      clearTimeout(rest);
      travelling = false;
    };
    const travel = () => {
      clearTimeout(rest);
      travelling = true;
      // Only there: on a slow page the wait can run out in the middle of a scroll.
      if (!("onscrollend" in window)) rest = setTimeout(arrive, REST_MS);
    };
    const onScroll = () => {
      update();
      if (travelling) travel();
    };
    /** What had focus when the window lost it. */
    let left: Element | null = null;

    const showFocused = (index: number, target: HTMLElement) => {
      const hold = holds[index];
      if (!hold) return;
      // The browser has scrolled to the target by now, so read the page again.
      update();
      const { fade } = storyStore.get();
      const member = memberOf(hold, target);
      if (member >= 0) {
        const shown = memberIndex(storyStore.get()) === member;
        if (shown && fade[index] === 1 && !travelling) return;
        travel();
        scrollToMember(member);
      } else if (fade[index] < 1) {
        // The nearest place where the scene is pinned and its text is solid:
        // its end, or for the hero, which fades from the start, its top. At
        // once, so that this and the browser's own jump are one move.
        const { top, bottom } = scenes[index].getBoundingClientRect();
        const offset = index === 0 ? top : bottom - window.innerHeight;
        window.scrollTo({ top: window.scrollY + offset, behavior: "instant" });
      }
    };

    const onFocusIn = ({ target }: FocusEvent) => {
      // Coming back to the window focuses the same element again. The visitor
      // may have scrolled away from it, so leave the page where it is.
      const returning = target === left;
      left = null;
      if (returning || !(target instanceof HTMLElement)) return;
      cancelAnimationFrame(pending);
      const index = holds.findIndex((hold) => hold?.contains(target));
      if (index < 0) return;
      // A click only reaches what is on show, and never moves the page.
      const unseen = target.closest("[data-gone], article:not([data-on])");
      if (!unseen && !target.matches(":focus-visible")) return;
      pending = requestAnimationFrame(() => showFocused(index, target));
    };
    const onWindowBlur = () => {
      left = document.activeElement;
    };

    update();
    const unsubscribe = stageLink.subscribe((frame) =>
      setClock(frame.clock.label),
    );
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    motion?.addEventListener("change", update);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("scrollend", arrive);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      unsubscribe();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", update);
      motion?.removeEventListener("change", update);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("scrollend", arrive);
      window.removeEventListener("blur", onWindowBlur);
      cancelAnimationFrame(pending);
      clearTimeout(rest);
    };
  }, []);

  return null;
}
