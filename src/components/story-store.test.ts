import { act, renderHook } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { storyStore, useStory } from "@/components/story-store";
import { INITIAL_STORY, type StoryState } from "@/lib/story";

const at = (s: number): StoryState => ({ ...INITIAL_STORY, s });

afterEach(() => {
  storyStore.set(INITIAL_STORY);
});

describe("storyStore", () => {
  it("starts at the top of the story", () => {
    expect(storyStore.get()).toEqual(INITIAL_STORY);
  });

  it("gives back what was set and tells subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = storyStore.subscribe(listener);
    storyStore.set(at(2));
    expect(storyStore.get().s).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    storyStore.set(at(3));
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("useStory", () => {
  it("follows the selected value", () => {
    const { result } = renderHook(() => useStory((state) => state.s > 1));
    expect(result.current).toBe(false);
    act(() => storyStore.set(at(2)));
    expect(result.current).toBe(true);
  });

  it("re-renders only when the selected value changes", () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useStory((state) => state.s > 1);
    });
    const before = renders;
    act(() => storyStore.set(at(2)));
    act(() => storyStore.set(at(2.5)));
    act(() => storyStore.set(at(3)));
    expect(renders).toBe(before + 1);
  });

  it("renders the initial story on the server", () => {
    storyStore.set(at(4));
    function Stage() {
      return createElement(
        "span",
        null,
        useStory((state) => state.s),
      );
    }
    expect(renderToString(createElement(Stage))).toBe("<span>0</span>");
  });
});
