import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Quote } from "@/components/quote";
import { storyStore } from "@/components/story-store";
import { site } from "@/content/site";
import { INITIAL_STORY } from "@/lib/story";

const at = (s: number) => storyStore.set({ ...INITIAL_STORY, s });

const renderQuote = () =>
  render(<Quote lines={site.contact.quote} by={site.contact.by} />);

const blockquote = () => {
  const element = screen.getByText(site.contact.by).closest("blockquote");
  if (!element) throw new Error("The quote is not in a blockquote");
  return element;
};

// jsdom has no IntersectionObserver. The quote's heading only needs one to
// exist here; its rising is covered in reveal-heading.test.tsx.
class InertIntersectionObserver {
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", InertIntersectionObserver);
});

afterEach(() => {
  act(() => storyStore.set(INITIAL_STORY));
  vi.unstubAllGlobals();
});

describe("Quote", () => {
  it("puts the quote and who said it in the server HTML", () => {
    const html = renderToString(
      <Quote lines={site.contact.quote} by={site.contact.by} />,
    );
    for (const line of site.contact.quote) expect(html).toContain(line);
    expect(html).toContain(site.contact.by);
    expect(html).not.toContain("data-on");
  });

  it("is not marked on at the top of the story", () => {
    renderQuote();
    expect(blockquote()).not.toHaveAttribute("data-on");
  });

  it("is marked on past the quote stage and off again before it", () => {
    renderQuote();
    act(() => at(4.8));
    expect(blockquote()).toHaveAttribute("data-on");
    act(() => at(4.7));
    expect(blockquote()).not.toHaveAttribute("data-on");
  });

  it("reads as the quote", () => {
    renderQuote();
    expect(blockquote().textContent.replace(/\s+/g, " ").trim()).toBe(
      `${site.contact.quote.join(" ")} ${site.contact.by}`,
    );
  });
});
