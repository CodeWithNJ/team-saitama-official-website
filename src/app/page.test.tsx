import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BuildSection } from "@/components/build-section";
import { builds } from "@/content/builds";
import { problems } from "@/content/problems";
import { site } from "@/content/site";
import { members } from "@/content/team";
import Home from "./page";

// Matches the text itself: jsdom has no layout, so its computed names drop the
// space at the end of each heading line, which browsers keep.
const headingReading = (level: number, text: string) => {
  const heading = screen
    .getAllByRole("heading", { level })
    .find(
      (element) => element.textContent.replace(/\s+/g, " ").trim() === text,
    );
  if (!heading) throw new Error(`No level ${level} heading reads "${text}"`);
  return heading;
};

const description = (index: number) =>
  screen.getByText(problems[index].text, { exact: false, selector: ".what" });

describe("home page", () => {
  it("has the team name as its only h1", () => {
    render(<Home />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(site.name);
  });

  it("presents every member with a LinkedIn link", () => {
    render(<Home />);
    for (const member of members) {
      const heading = headingReading(3, member.name);
      const article = heading.closest("article");
      expect(article).not.toBeNull();
      expect(article).toHaveTextContent(member.job);
      expect(article).toHaveTextContent(member.headline);
      expect(article).toHaveTextContent(member.detail);
      const link = within(article!).getByRole("link", {
        name: `See ${member.name.split(" ").slice(0, -1).join(" ")} on LinkedIn`,
      });
      expect(link).toHaveAttribute("href", member.linkedin);
    }
  });

  it("starts the team leader's job line with the role", () => {
    render(<Home />);
    const leader = members.find((member) => member.teamRole)!;
    expect(
      screen.getByText(`${leader.teamRole}. ${leader.job}`),
    ).toBeInTheDocument();
  });

  it("presents every build under its problem, read with spaces between lines", () => {
    render(<Home />);
    for (const build of builds) {
      const section = headingReading(2, build.problem.join(" ")).closest(
        "section",
      );
      for (const text of [build.name, build.what, build.result, build.event]) {
        expect(section).toHaveTextContent(text);
      }
    }
  });

  it("points the navigation at sections that exist", () => {
    const { container } = render(<Home />);
    const nav = within(screen.getByRole("navigation", { name: "Main" }));
    const targets = nav
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(targets).toEqual(["#team", "#work", "#contact"]);
    for (const target of [...targets, "#top", "#problems"]) {
      expect(container.querySelector(`section${target}`)).not.toBeNull();
    }
  });

  it("closes with the quote and a link to the team leader", () => {
    render(<Home />);
    const leader = members.find((member) => member.teamRole)!;
    expect(screen.getByRole("blockquote")).toHaveTextContent(
      site.contact.quote.join(" "),
    );
    expect(
      screen.getByRole("link", { name: site.contact.action }),
    ).toHaveAttribute("href", leader.linkedin);
  });
});

describe("problem picker", () => {
  it("starts on the first problem and keeps the others in the HTML", () => {
    render(<Home />);
    problems.forEach((problem, index) => {
      expect(
        screen.getByRole("button", { name: problem.title }),
      ).toHaveAttribute("aria-pressed", String(index === 0));
      if (index === 0) expect(description(index)).toBeVisible();
      else expect(description(index)).not.toBeVisible();
      expect(description(index)).toHaveTextContent(
        `Built by ${problem.builtBy}.`,
      );
    });
  });

  it("shows the chosen problem and marks its button", () => {
    render(<Home />);
    const button = screen.getByRole("button", { name: problems[2].title });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: problems[0].title }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(description(2)).toBeVisible();
    expect(description(0)).not.toBeVisible();
    expect(description(2).closest("[aria-live='polite']")).not.toBeNull();
  });

  it("uses native buttons that take focus, so Enter and Space choose", () => {
    render(<Home />);
    for (const problem of problems) {
      const button = screen.getByRole("button", { name: problem.title });
      expect(button.tagName).toBe("BUTTON");
      expect(button).toBeEnabled();
      button.focus();
      expect(button).toHaveFocus();
      expect(button.tabIndex).toBe(0);
    }
  });
});

describe("demo and code links", () => {
  const bare = { ...builds[0], demoUrl: undefined, codeUrl: undefined };

  it("are left out while their URL is missing", () => {
    render(<BuildSection build={bare} />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("appear one by one when their URL exists", () => {
    render(
      <BuildSection build={{ ...bare, demoUrl: "https://example.com/demo" }} />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Watch the demo" }),
    ).toHaveAttribute("href", "https://example.com/demo");
  });

  it("show the code link on its own too", () => {
    render(
      <BuildSection build={{ ...bare, codeUrl: "https://example.com/code" }} />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Read the code" })).toHaveAttribute(
      "href",
      "https://example.com/code",
    );
  });
});
