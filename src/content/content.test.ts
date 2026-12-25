import { describe, expect, it } from "vitest";

import { builds } from "@/content/builds";
import { problems } from "@/content/problems";
import { site } from "@/content/site";
import { members } from "@/content/team";

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object")
    return Object.values(value).flatMap(strings);
  return [];
}

describe("content", () => {
  it("has five members, two builds and five problems", () => {
    expect(members).toHaveLength(5);
    expect(builds).toHaveLength(2);
    expect(problems).toHaveLength(5);
  });

  it("uses each id once", () => {
    const ids = [...members, ...builds, ...problems].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("names Keshav as the only team leader", () => {
    expect(
      members.filter(({ teamRole }) => teamRole).map(({ name }) => name),
    ).toEqual(["Keshav Jha"]);
  });

  it.each(members)(
    "links $name to an https LinkedIn profile",
    ({ linkedin }) => {
      const url = new URL(linkedin);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe("www.linkedin.com");
      expect(url.pathname).toMatch(/^\/in\/[^/]+\/$/);
    },
  );

  it("has no empty strings", () => {
    const all = strings([members, builds, problems, site]);
    expect(all.length).toBeGreaterThan(0);
    expect(all.filter((text) => text.trim() === "")).toEqual([]);
  });
});
