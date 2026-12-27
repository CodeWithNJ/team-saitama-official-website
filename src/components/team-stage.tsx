"use client";

import { animate, type AnimationPlaybackControlsWithThen } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

import { storyStore, useStory } from "@/components/story-store";
import {
  EASE,
  INTRO_OUT_DURATION,
  MEMBER_CHILD_DURATION,
  MEMBER_CHILD_RISE_PX,
  MEMBER_CHILD_STAGGER,
  MEMBER_NAME_DURATION,
  MEMBER_OUT_DURATION,
} from "@/lib/motion";
import {
  INITIAL_STORY,
  memberIndex,
  memberSide,
  type MemberIndex,
} from "@/lib/story";

/** The name words start this far down, inside their mask. */
const NAME_OFFSET = "108%";

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function intro(hold: HTMLElement): HTMLElement | null {
  return hold.querySelector<HTMLElement>(":scope > .intro");
}

/** The intro for -1, a member's article for 0 to 4. */
function panel(hold: HTMLElement, index: MemberIndex): HTMLElement | null {
  if (index === -1) return intro(hold);
  return hold.querySelectorAll<HTMLElement>(":scope > article")[index] ?? null;
}

/** The words of the member's name, which rise out of their masks. */
function nameWords(article: HTMLElement): HTMLElement[] {
  return [...article.querySelectorAll<HTMLElement>("h3 .mask > span")];
}

/** Role, line, story and link, which fade up one after another. */
function storyParts(article: HTMLElement): HTMLElement[] {
  return [...article.querySelectorAll<HTMLElement>(":scope > div > *")];
}

function clearMotionStyles(element: HTMLElement) {
  element.style.opacity = "";
  element.style.transform = "";
}

function clearPanel(element: HTMLElement) {
  clearMotionStyles(element);
  if (element.tagName === "ARTICLE") {
    [...nameWords(element), ...storyParts(element)].forEach(clearMotionStyles);
  }
}

function currentOpacity(element: HTMLElement): number {
  const value = Number.parseFloat(getComputedStyle(element).opacity);
  return Number.isNaN(value) ? 1 : value;
}

/**
 * Shows panel `index` and no other, with no motion. The CSS makes the others
 * invisible but keeps them for screen readers and the keyboard; `StoryScroll`
 * scrolls to one that takes focus.
 */
function showOnly(hold: HTMLElement, index: MemberIndex) {
  const introPanel = intro(hold);
  if (index === -1) introPanel?.removeAttribute("data-off");
  else introPanel?.setAttribute("data-off", "");
  hold
    .querySelectorAll<HTMLElement>(":scope > article")
    .forEach((article, i) => {
      if (i === index) article.setAttribute("data-on", "");
      else article.removeAttribute("data-on");
    });
}

type Stage = {
  /** Moves to panel `target`, cancelling anything still running. */
  go(target: MemberIndex): void;
  dispose(): void;
};

/**
 * Drives one team frame. It starts by showing `first` with no motion; every
 * `go` after that runs the reference's sequence, mode "wait": the panel on
 * screen fades out, then the new one comes in.
 */
function createStage(hold: HTMLElement, first: MemberIndex): Stage {
  let shown: MemberIndex = first;
  let run = 0;
  let busy = false;
  let animations: AnimationPlaybackControlsWithThen[] = [];

  const firstPanel = panel(hold, first);
  if (firstPanel) clearPanel(firstPanel);
  showOnly(hold, first);

  function stopAnimations() {
    animations.forEach((animation) => animation.stop());
    animations = [];
  }

  function track(animation: AnimationPlaybackControlsWithThen) {
    animations.push(animation);
    return animation;
  }

  function enter(target: MemberIndex, reduced: boolean) {
    const element = panel(hold, target);
    if (!element) return;

    if (target === -1) {
      element.style.opacity = "0";
      showOnly(hold, target);
      // No transition given, as in the reference: Motion's default fade.
      track(animate(element, { opacity: [0, 1] }));
      return;
    }

    const words = nameWords(element);
    const parts = storyParts(element);
    clearMotionStyles(element);
    words.forEach((word) => {
      word.style.transform = reduced ? "" : `translateY(${NAME_OFFSET})`;
    });
    parts.forEach((part) => {
      part.style.opacity = "0";
      part.style.transform = reduced
        ? ""
        : `translateY(${MEMBER_CHILD_RISE_PX}px)`;
    });
    showOnly(hold, target);

    // One stagger over the whole article, name words first. Under reduced
    // motion nothing moves; the fades stay, as in Motion's "user" mode.
    if (!reduced) {
      words.forEach((word, i) => {
        track(
          animate(
            word,
            { y: [NAME_OFFSET, "0%"] },
            {
              duration: MEMBER_NAME_DURATION,
              ease: EASE,
              delay: i * MEMBER_CHILD_STAGGER,
            },
          ),
        );
      });
    }
    parts.forEach((part, i) => {
      track(
        animate(
          part,
          reduced
            ? { opacity: [0, 1] }
            : { opacity: [0, 1], y: [MEMBER_CHILD_RISE_PX, 0] },
          {
            duration: MEMBER_CHILD_DURATION,
            ease: EASE,
            delay: (words.length + i) * MEMBER_CHILD_STAGGER,
          },
        ),
      );
    });
  }

  async function go(target: MemberIndex) {
    if (target === shown && !busy) return;
    const current = ++run;
    stopAnimations();
    busy = true;
    const reduced = prefersReducedMotion();
    const outgoing = panel(hold, shown);

    if (target === shown) {
      // Back before the old one had gone: bring it back as it is.
      if (outgoing) {
        if (outgoing.tagName === "ARTICLE") {
          [...nameWords(outgoing), ...storyParts(outgoing)].forEach(
            clearMotionStyles,
          );
        }
        await track(
          animate(
            outgoing,
            { opacity: [currentOpacity(outgoing), 1] },
            { duration: MEMBER_OUT_DURATION },
          ),
        );
      }
    } else {
      if (outgoing) {
        await track(
          animate(
            outgoing,
            { opacity: [currentOpacity(outgoing), 0] },
            {
              duration: shown === -1 ? INTRO_OUT_DURATION : MEMBER_OUT_DURATION,
            },
          ),
        );
      }
      if (current !== run) return;
      if (outgoing) clearMotionStyles(outgoing);
      shown = target;
      enter(target, reduced);
    }
    if (current === run) busy = false;
  }

  return {
    go(target) {
      void go(target);
    },
    dispose() {
      run += 1;
      stopAnimations();
    },
  };
}

/**
 * The team's sticky frame. It shows the intro or one member's article, on the
 * side `memberSide` gives, and moves between them as the reference does.
 *
 * All five articles and the intro arrive in the server HTML as `children`.
 * Until hydration nothing is marked, so without JavaScript every member reads.
 * The first state is applied without motion, so a page opened mid-team shows
 * the right member at once. The DOM is written directly, not through state.
 */
export function TeamStage({ children }: { children: ReactNode }) {
  const index = useStory(memberIndex);
  const holdRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Stage | null>(null);

  // The first state is the first one the scroll reader publishes, applied with
  // no motion. `StoryScroll` publishes in its layout effect, which runs after
  // this one, so a page opened mid-team never paints the intro first.
  useLayoutEffect(() => {
    const hold = holdRef.current;
    if (!hold) return;
    const start = () => {
      stageRef.current = createStage(hold, memberIndex(storyStore.get()));
    };
    let unsubscribe = () => {};
    if (storyStore.get() !== INITIAL_STORY) {
      start();
    } else {
      unsubscribe = storyStore.subscribe(() => {
        unsubscribe();
        unsubscribe = () => {};
        start();
      });
    }
    return () => {
      unsubscribe();
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    stageRef.current?.go(index);
  }, [index]);

  return (
    <div className="hold" ref={holdRef} data-side={memberSide(index)}>
      {children}
    </div>
  );
}
