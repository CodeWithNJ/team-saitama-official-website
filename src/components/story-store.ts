import { useSyncExternalStore } from "react";

import { INITIAL_STORY, type StoryState } from "@/lib/story";

let current: StoryState = INITIAL_STORY;
const listeners = new Set<() => void>();

/** The scroll story, written by `StoryScroll` and read by the page and the canvas. */
export const storyStore = {
  get(): StoryState {
    return current;
  },
  set(state: StoryState): void {
    current = state;
    listeners.forEach((listener) => listener());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

const getServerSnapshot = () => INITIAL_STORY;

/** `select` must return a primitive, so a component re-renders only when it changes. */
export function useStory<T extends string | number | boolean>(
  select: (state: StoryState) => T,
): T {
  return useSyncExternalStore(
    storyStore.subscribe,
    () => select(storyStore.get()),
    () => select(getServerSnapshot()),
  );
}
