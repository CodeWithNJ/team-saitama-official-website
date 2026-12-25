import { act, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";
import { site } from "@/content/site";
import { RevealHeading } from "./reveal-heading";

type Observed = {
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
  targets: Element[];
  disconnect: Mock<() => void>;
};

let observers: Observed[] = [];

class FakeIntersectionObserver {
  private readonly record: Observed;

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.record = {
      callback,
      options,
      targets: [],
      disconnect: vi.fn<() => void>(),
    };
    observers.push(this.record);
  }

  observe(target: Element) {
    this.record.targets.push(target);
  }

  disconnect() {
    this.record.disconnect();
  }

  unobserve() {}

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

const intersect = (observed: Observed, isIntersecting: boolean) => {
  act(() => {
    observed.callback(
      [
        {
          isIntersecting,
          target: observed.targets[0],
        } as IntersectionObserverEntry,
      ],
      observed as unknown as IntersectionObserver,
    );
  });
};

const lines = site.team.lines;
const reading = lines.join(" ");

const heading = () =>
  screen
    .getAllByRole("heading")
    .find(
      (element) => element.textContent.replace(/\s+/g, " ").trim() === reading,
    );

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RevealHeading", () => {
  it("renders every line as readable text in one heading", () => {
    render(<RevealHeading lines={lines} />);
    const element = heading();
    expect(element).toBeDefined();
    expect(element?.tagName).toBe("H2");
    for (const line of lines) expect(screen.getByText(line)).toBeVisible();
  });

  it("renders as the element it is asked for", () => {
    render(<RevealHeading as="p" lines={site.hero.lines} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText(site.hero.lines[0]).closest("p")).not.toBeNull();
  });

  it("is not marked in view until the observer says so", () => {
    render(<RevealHeading lines={lines} />);
    expect(heading()).not.toHaveAttribute("data-in");
  });

  it("observes at a fifth in view and marks entering and leaving", () => {
    render(<RevealHeading lines={lines} />);
    expect(observers).toHaveLength(1);
    const [observed] = observers;
    expect(observed.options?.threshold).toBe(0.2);
    expect(observed.targets).toEqual([heading()]);

    intersect(observed, true);
    expect(heading()).toHaveAttribute("data-in");

    intersect(observed, false);
    expect(heading()).not.toHaveAttribute("data-in");

    intersect(observed, true);
    expect(heading()).toHaveAttribute("data-in");
  });

  it("shows its lines at once when there is no IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<RevealHeading lines={lines} />);
    expect(heading()).toHaveAttribute("data-in");
  });

  it("stops observing when it unmounts", () => {
    const { unmount } = render(<RevealHeading lines={lines} />);
    const [observed] = observers;
    expect(observed.disconnect).not.toHaveBeenCalled();
    unmount();
    expect(observed.disconnect).toHaveBeenCalledTimes(1);
  });
});
