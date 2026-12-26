import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MotionGlobalConfig } from "motion/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { problems } from "@/content/problems";
import { stageLink } from "@/components/stage-link";
import { storyStore } from "@/components/story-store";
import { SKETCHES } from "@/engine/sketches";
import { INITIAL_STORY } from "@/lib/story";
import { PROBLEM_ROTATION_MS } from "@/lib/motion";
import { ProblemPicker } from "./problem-picker";

const motionSettings = vi.hoisted(() => ({ reduced: false }));

vi.mock("motion/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("motion/react")>();
  return { ...actual, useReducedMotion: () => motionSettings.reduced };
});

const setStage = (s: number) => {
  act(() => storyStore.set({ ...INITIAL_STORY, s }));
};

const pressedIndex = () =>
  screen
    .getAllByRole("button")
    .findIndex((button) => button.getAttribute("aria-pressed") === "true");

const tick = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

/** The description that is not hidden. */
const shownText = () =>
  Array.from(document.querySelectorAll<HTMLElement>(".what"))
    .filter((paragraph) => !paragraph.hidden)
    .map((paragraph) => paragraph.textContent);

beforeEach(() => {
  MotionGlobalConfig.skipAnimations = true;
});

afterEach(() => {
  vi.useRealTimers();
  motionSettings.reduced = false;
  MotionGlobalConfig.skipAnimations = false;
  act(() => storyStore.set(INITIAL_STORY));
});

describe("ProblemPicker rotation", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("does not rotate while the problems are off screen", () => {
    render(<ProblemPicker problems={problems} />);
    tick(PROBLEM_ROTATION_MS * 3);
    expect(pressedIndex()).toBe(0);

    setStage(3.6);
    tick(PROBLEM_ROTATION_MS * 3);
    expect(pressedIndex()).toBe(0);

    setStage(4.4);
    tick(PROBLEM_ROTATION_MS * 3);
    expect(pressedIndex()).toBe(0);
  });

  it("moves to the next problem every 7600ms while on screen, and wraps", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);

    tick(PROBLEM_ROTATION_MS - 1);
    expect(pressedIndex()).toBe(0);
    tick(1);
    expect(pressedIndex()).toBe(1);
    tick(PROBLEM_ROTATION_MS);
    expect(pressedIndex()).toBe(2);
    tick(PROBLEM_ROTATION_MS * (problems.length - 3));
    expect(pressedIndex()).toBe(problems.length - 1);
    tick(PROBLEM_ROTATION_MS);
    expect(pressedIndex()).toBe(0);
  });

  it("pauses when the problems leave the screen", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    tick(PROBLEM_ROTATION_MS);
    expect(pressedIndex()).toBe(1);

    setStage(4.5);
    tick(PROBLEM_ROTATION_MS * 3);
    expect(pressedIndex()).toBe(1);
  });

  it("stops for good once the visitor picks a problem", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    act(() => {
      screen.getByRole("button", { name: problems[3].title }).click();
    });
    tick(PROBLEM_ROTATION_MS * 5);
    expect(pressedIndex()).toBe(3);
  });

  it("announces descriptions only after the visitor picks one", () => {
    render(<ProblemPicker problems={problems} />);
    const region = () =>
      screen
        .getByText(problems[pressedIndex()].text, { exact: false })
        .closest("[aria-live]");
    expect(region()).toHaveAttribute("aria-live", "off");

    setStage(4);
    tick(PROBLEM_ROTATION_MS * 2);
    expect(pressedIndex()).toBe(2);
    expect(region()).toHaveAttribute("aria-live", "off");

    fireEvent.click(screen.getByRole("button", { name: problems[1].title }));
    expect(region()).toHaveAttribute("aria-live", "polite");
  });

  it("never rotates under reduced motion", () => {
    motionSettings.reduced = true;
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    tick(PROBLEM_ROTATION_MS * 5);
    expect(pressedIndex()).toBe(0);
  });
});

describe("ProblemPicker sketches", () => {
  const engine = { hover: vi.fn(), sketch: vi.fn() };
  const click = (index: number) =>
    fireEvent.click(
      screen.getByRole("button", { name: problems[index].title }),
    );

  beforeEach(() => {
    vi.useFakeTimers();
    stageLink.connect(engine);
    // Forget the sketch every new engine is asked for.
    engine.sketch.mockClear();
  });

  afterEach(() => {
    stageLink.sketch(0);
    stageLink.connect(null);
  });

  it("has a sketch for every problem", () => {
    expect(SKETCHES).toHaveLength(problems.length);
  });

  it("asks for none while the scene is off screen and nothing is chosen", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(3.6);
    expect(engine.sketch).not.toHaveBeenCalled();
  });

  it("starts the chosen sketch each time the scene comes into view", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(3.7);
    expect(engine.sketch.mock.calls).toEqual([[0]]);
    // Moving within the scene is not coming into view.
    setStage(4);
    expect(engine.sketch).toHaveBeenCalledTimes(1);

    click(2);
    setStage(4.5);
    engine.sketch.mockClear();
    setStage(4.3);
    expect(engine.sketch.mock.calls).toEqual([[2]]);
  });

  it("starts nothing when the scene leaves the view", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    click(1);
    engine.sketch.mockClear();
    setStage(4.5);
    setStage(5);
    expect(engine.sketch).not.toHaveBeenCalled();
  });

  it.each([
    ["on screen", 4],
    ["off screen", 3],
  ])("draws another problem once when it is chosen %s", (_, s) => {
    render(<ProblemPicker problems={problems} />);
    setStage(s);
    engine.sketch.mockClear();
    click(3);
    expect(engine.sketch.mock.calls).toEqual([[3]]);
  });

  it("draws the same problem again when it is clicked again", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    engine.sketch.mockClear();
    click(0);
    click(0);
    expect(engine.sketch.mock.calls).toEqual([[0], [0]]);
  });

  it("draws each problem once as the picker rotates", () => {
    render(<ProblemPicker problems={problems} />);
    setStage(4);
    engine.sketch.mockClear();
    problems.forEach(() => tick(PROBLEM_ROTATION_MS));
    expect(engine.sketch.mock.calls).toEqual([[1], [2], [3], [4], [0]]);
  });

  it("sends each sketch once under Strict Mode", () => {
    act(() => storyStore.set({ ...INITIAL_STORY, s: 4 }));
    render(
      <StrictMode>
        <ProblemPicker problems={problems} />
      </StrictMode>,
    );
    expect(engine.sketch.mock.calls).toEqual([[0]]);
    tick(PROBLEM_ROTATION_MS);
    click(3);
    click(3);
    expect(engine.sketch.mock.calls).toEqual([[0], [1], [3], [3]]);
  });
});

describe("ProblemPicker descriptions", () => {
  it("shows only the first description at first", () => {
    render(<ProblemPicker problems={problems} />);
    expect(shownText()).toEqual([
      `${problems[0].text} Built by ${problems[0].builtBy}.`,
    ]);
    expect(
      screen
        .getByText(problems[0].text, { exact: false })
        .closest("[aria-live]"),
    ).toHaveAttribute("aria-live", "off");
  });

  it("shows the description a visitor clicks", async () => {
    render(<ProblemPicker problems={problems} />);
    fireEvent.click(screen.getByRole("button", { name: problems[2].title }));

    expect(
      screen.getByRole("button", { name: problems[2].title }),
    ).toHaveAttribute("aria-pressed", "true");
    await waitFor(() =>
      expect(shownText()).toEqual([
        `${problems[2].text} Built by ${problems[2].builtBy}.`,
      ]),
    );
    expect(screen.getByText(problems[2].text, { exact: false })).toBeVisible();
  });

  it("shows the description chosen from the keyboard", async () => {
    render(<ProblemPicker problems={problems} />);
    const button = screen.getByRole("button", { name: problems[4].title });
    button.focus();
    expect(button).toHaveFocus();
    // A native button turns Enter and Space into a click.
    act(() => {
      button.dispatchEvent(
        new MouseEvent("click", { bubbles: true, detail: 0 }),
      );
    });

    await waitFor(() =>
      expect(shownText()).toEqual([
        `${problems[4].text} Built by ${problems[4].builtBy}.`,
      ]),
    );
  });

  it("puts every description in the server HTML", () => {
    const html = renderToString(<ProblemPicker problems={problems} />);
    const container = document.createElement("div");
    container.innerHTML = html;
    const texts = Array.from(container.querySelectorAll(".what")).map(
      (paragraph) => paragraph.textContent,
    );
    expect(texts).toEqual(
      problems.map((problem) => `${problem.text} Built by ${problem.builtBy}.`),
    );
    expect(container.querySelectorAll(".what:not([hidden])")).toHaveLength(1);
    expect(container.querySelector("[aria-live]")).toHaveAttribute(
      "aria-live",
      "off",
    );
    // Hidden ones must still be readable when the no-JavaScript style un-hides them.
    expect(html).not.toMatch(/opacity:\s*0/);
  });
});
