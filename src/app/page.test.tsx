import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BuildSection } from "@/components/build-section";
import { builds } from "@/content/builds";
import { problems } from "@/content/problems";
import { site } from "@/content/site";
import { members } from "@/content/team";
import cityPoster from "@/assets/art/city-poster.webp";
import { urlOf } from "@/engine/assets";
import Home from "./page";

// The engine needs WebGL2, which jsdom doesn't have. Its own tests cover it.
vi.mock("@/engine/engine", () => ({
  startEngine: () => ({
    first: Promise.resolve(),
    go() {},
    snap() {},
    hover() {},
    sketch() {},
    stop() {},
  }),
}));

// jsdom has no layout, so every rectangle is empty and StoryScroll would fade
// out every pinned scene. Lay the scenes out as a 900px-high browser does at the
// top of the page, with the reference's lengths in viewport heights.
const VIEWPORT = 900;
const SCENE_LENGTHS = [2.7, 7.6, 2.1, 2.1, 2.1, 2.5];
const emptyRect = Element.prototype.getBoundingClientRect;

beforeEach(() => {
  vi.stubGlobal("innerHeight", VIEWPORT);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      const index = [...document.querySelectorAll(".scene")].indexOf(this);
      if (index < 0) return emptyRect.call(this);
      const top = SCENE_LENGTHS.slice(0, index).reduce(
        (sum, length) => sum + length * VIEWPORT,
        0,
      );
      const height = SCENE_LENGTHS[index] * VIEWPORT;
      return DOMRect.fromRect({ x: 0, y: top, width: 1440, height });
    },
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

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

describe("server HTML", () => {
  // Parse what the server sends, before any client code runs.
  const serverPage = () => {
    const page = document.createElement("div");
    page.innerHTML = renderToString(<Home />);
    return page;
  };
  const readable = (element: Element) =>
    element.textContent.replace(/\s+/g, " ");

  it("has all five members, none of them hidden", () => {
    const page = serverPage();
    const articles = [...page.querySelectorAll("article")];
    for (const member of members) {
      const article = articles.find((candidate) =>
        readable(candidate).includes(member.name),
      );
      expect(article, member.name).toBeDefined();
      for (const text of [member.job, member.headline, member.detail]) {
        expect(readable(article!)).toContain(text);
      }
    }
    // Nothing the server sends may hide a member or the intro: the client
    // marks who is showing only after hydration.
    expect(articles).toHaveLength(members.length);
    for (const article of articles) {
      for (const attribute of ["hidden", "data-on", "data-off", "style"]) {
        expect(article).not.toHaveAttribute(attribute);
      }
    }
    const intro = page.querySelector("#team .intro");
    expect(intro).not.toBeNull();
    expect(intro).not.toHaveAttribute("data-off");
  });

  it("preloads the lighter city painting first, as the poster loads it", () => {
    const preloads = [
      ...serverPage().querySelectorAll('link[rel="preload"][as="image"]'),
    ];
    expect(preloads.map((link) => link.getAttribute("href"))).toEqual([
      urlOf(cityPoster),
    ]);
    expect(preloads[0]).toHaveAttribute("fetchpriority", "high");
    // The poster must use the same file, or both would be downloaded.
    expect(readFileSync("src/app/globals.css", "utf8")).toContain(
      'url("../assets/art/city-poster.webp")',
    );
    // With crossorigin the browser would download the painting twice.
    expect(preloads[0]).not.toHaveAttribute("crossorigin");
  });

  it("has every problem description", () => {
    const text = readable(serverPage());
    for (const problem of problems) {
      expect(text).toContain(problem.title);
      expect(text).toContain(problem.text);
    }
  });

  it("has the canvas right after the poster, hidden from screen readers", () => {
    const page = serverPage();
    const canvases = page.querySelectorAll("canvas");
    expect(canvases).toHaveLength(1);
    const canvas = canvases[0];
    expect(canvas.previousElementSibling).toHaveClass("poster");
    expect(canvas.nextElementSibling?.tagName).toBe("HEADER");
    // Nothing else: the fade-in and the fallback are set by the client.
    expect(canvas.getAttributeNames()).toEqual(["aria-hidden"]);
    expect(canvas).toHaveAttribute("aria-hidden", "true");
  });

  it("has the team name as its h1, which only CSS may hide", () => {
    const headings = serverPage().querySelectorAll("h1");
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(site.name);
    expect(headings[0].closest("[hidden], [aria-hidden]")).toBeNull();
  });

  it("has a button for every lit window, between the header and the page", () => {
    const page = serverPage();
    const layer = page.querySelector(".lit");
    expect(layer?.previousElementSibling?.tagName).toBe("HEADER");
    const chairs = layer?.nextElementSibling;
    expect(chairs).toHaveClass("chairs");
    expect(chairs?.nextElementSibling?.tagName).toBe("MAIN");
    expect(layer?.querySelectorAll("button")).toHaveLength(members.length);
  });

  it("has the chair names, out of the tab order and hidden from screen readers", () => {
    const names = [...serverPage().querySelectorAll(".chairs button")];
    expect(names.map((name) => name.textContent)).toEqual(
      members.map((member) => member.shortName),
    );
    for (const name of names) {
      expect(name).toHaveAttribute("aria-hidden", "true");
      expect(name).toHaveAttribute("tabindex", "-1");
    }
  });

  it("has the header clock, hidden from screen readers", () => {
    const clock = serverPage().querySelector("header .time");
    expect(clock).not.toBeNull();
    expect(clock).toHaveAttribute("aria-hidden", "true");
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

  it("shows the chosen problem and marks its button", async () => {
    render(<Home />);
    const button = screen.getByRole("button", { name: problems[2].title });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: problems[0].title }),
    ).toHaveAttribute("aria-pressed", "false");
    // The old description fades out before the new one is shown.
    await waitFor(() => expect(description(2)).toBeVisible());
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
