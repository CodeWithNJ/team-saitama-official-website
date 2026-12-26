"use client";

import { useEffect, useRef, useState } from "react";

import { createRain, type RainSound } from "@/components/rain-sound";
import { storyStore } from "@/components/story-store";

/**
 * The header's rain toggle. The sound, and its audio context, are made on the
 * first press only, then follow the story without going through React state.
 */
export function RainButton() {
  const [on, setOn] = useState(false);
  const soundRef = useRef<RainSound | null>(null);

  useEffect(() => {
    const unsubscribe = storyStore.subscribe(() => {
      soundRef.current?.at(storyStore.get().s);
    });
    const stop = () => {
      soundRef.current?.stop();
      soundRef.current = null;
      setOn(false);
    };
    window.addEventListener("pagehide", stop);
    return () => {
      unsubscribe();
      window.removeEventListener("pagehide", stop);
      soundRef.current?.stop();
      soundRef.current = null;
    };
  }, []);

  const press = () => {
    if (!soundRef.current) {
      try {
        soundRef.current = createRain();
      } catch {
        // No Web Audio: the button stays off.
        return;
      }
    }
    const next = !on;
    soundRef.current.at(storyStore.get().s);
    soundRef.current.toggle(next);
    setOn(next);
  };

  const state = on ? "on" : "off";
  // The label keeps the name to "Rain on/off": on phones the CSS adds a second
  // "Rain" before the clipped span, and both would be read out.
  return (
    <button
      type="button"
      aria-label={`Rain ${state}`}
      aria-pressed={on}
      onClick={press}
    >
      <span>Rain</span> {state}
    </button>
  );
}
