"use client";

import { useEffect, useRef } from "react";

import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { startEngine } from "@/engine/engine";
import type { Engine } from "@/engine/types";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Set on the canvas when drawing fails, so the page keeps the spec 001 look. */
const PLAIN = "plain";

/**
 * The full-screen canvas behind the page. Starts the engine, feeds it the
 * scroll story from `storyStore` and stops it on unmount. `stageLink` carries
 * its frames to the buttons over it and their hover back. Nothing here is React
 * state, so the page never re-renders per frame.
 */
export function CanvasStage() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const motion =
      typeof window.matchMedia === "function"
        ? window.matchMedia(REDUCED_MOTION)
        : null;

    let engine: Engine | null = null;
    let unsubscribe: (() => void) | null = null;
    /** Bumped whenever the running engine is stopped, so late calls from it are ignored. */
    let run = 0;

    const halt = () => {
      run += 1;
      unsubscribe?.();
      unsubscribe = null;
      stageLink.connect(null);
      engine?.stop();
      engine = null;
    };

    // A failure is remembered on the canvas itself, so neither a change of the
    // reduced-motion setting nor Strict Mode's remount tries again or warns twice.
    const fail = (error: unknown) => {
      halt();
      if (canvas.classList.contains(PLAIN)) return;
      canvas.classList.add(PLAIN);
      console.warn("SaiTama: drawing without WebGL.", error);
    };

    const start = () => {
      if (canvas.classList.contains(PLAIN)) return;
      const mine = run;
      let started: Engine;
      try {
        started = startEngine(canvas, {
          still: motion?.matches ?? false,
          onFrame: (frame) => {
            if (run === mine) stageLink.publish(frame);
          },
          onFail: (error) => {
            if (run === mine) fail(error);
          },
        });
      } catch (error) {
        fail(error);
        return;
      }
      // onFail may already have fired while the engine was starting.
      if (run !== mine) {
        started.stop();
        return;
      }
      engine = started;
      stageLink.connect(started);
      const { s, q } = storyStore.get();
      started.snap(s, q);
      unsubscribe = storyStore.subscribe(() => {
        const story = storyStore.get();
        started.go(story.s, story.q);
      });
    };

    const restart = () => {
      halt();
      start();
    };

    start();
    motion?.addEventListener("change", restart);
    return () => {
      motion?.removeEventListener("change", restart);
      halt();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
