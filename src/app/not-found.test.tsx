import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import NotFound, { metadata } from "./not-found";

describe("Page not found", () => {
  it("has its own browser title", () => {
    expect(metadata.title).toBe("Page not found");
  });

  it("has one main heading that reads as a sentence", () => {
    render(<NotFound />);
    const headings = screen.getAllByRole("heading");
    expect(headings).toHaveLength(1);
    expect(headings[0].tagName).toBe("H1");
    expect(headings[0].textContent?.trim()).toBe("This window is dark.");
  });

  it("says what happened", () => {
    render(<NotFound />);
    expect(
      screen.getByText("There is no page at this address."),
    ).toBeInTheDocument();
  });

  it("links home from the wordmark and the button, and nowhere else", () => {
    render(<NotFound />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      site.name,
      "Go to the home page",
    ]);
    for (const link of links) expect(link).toHaveAttribute("href", "/");
  });

  it("marks the wordmark as shown, so the story's CSS doesn't hide it", () => {
    render(<NotFound />);
    expect(screen.getByRole("link", { name: site.name })).toHaveAttribute(
      "data-shown",
    );
  });
});
