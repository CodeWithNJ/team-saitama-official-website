import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { storyStore } from "@/components/story-store";
import { site } from "@/content/site";
import { INITIAL_STORY } from "@/lib/story";
import { SiteHeader } from "./site-header";

const wordmark = () =>
  screen.getByRole("link", { name: `${site.name}, back to the top` });

const atStage = (s: number) => {
  act(() => {
    storyStore.set({ ...INITIAL_STORY, s });
  });
};

afterEach(() => {
  storyStore.set(INITIAL_STORY);
});

describe("SiteHeader", () => {
  it("hides the wordmark over the hero", () => {
    render(<SiteHeader />);
    expect(wordmark()).not.toHaveAttribute("data-shown");
    atStage(0.3);
    expect(wordmark()).not.toHaveAttribute("data-shown");
  });

  it("shows the wordmark only while the stage is inside 0.3 to 4.6", () => {
    render(<SiteHeader />);
    atStage(0.31);
    expect(wordmark()).toHaveAttribute("data-shown");
    atStage(4.59);
    expect(wordmark()).toHaveAttribute("data-shown");
    atStage(4.6);
    expect(wordmark()).not.toHaveAttribute("data-shown");
    atStage(5);
    expect(wordmark()).not.toHaveAttribute("data-shown");
  });

  it("is marked for the sunrise only past stage 4.55", () => {
    render(<SiteHeader />);
    const header = screen.getByRole("banner");
    expect(header).not.toHaveAttribute("data-day");
    atStage(4.55);
    expect(header).not.toHaveAttribute("data-day");
    atStage(4.56);
    expect(header).toHaveAttribute("data-day");
    atStage(4);
    expect(header).not.toHaveAttribute("data-day");
  });

  it("keeps the wordmark pointing at the top and the main links", () => {
    render(<SiteHeader />);
    expect(wordmark()).toHaveAttribute("href", "#top");
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    expect(nav.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Team",
      "Work",
      "Contact",
    ]);
  });

  it("ends the nav with the rain toggle, off", () => {
    render(<SiteHeader />);
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const buttons = nav.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName("Rain off");
    expect(buttons[0]).toHaveAttribute("aria-pressed", "false");
  });

  it("has a clock that screen readers skip", () => {
    const { container } = render(<SiteHeader />);
    const clock = container.querySelector("header .time");
    expect(clock).not.toBeNull();
    expect(clock).toHaveAttribute("aria-hidden", "true");
  });
});
