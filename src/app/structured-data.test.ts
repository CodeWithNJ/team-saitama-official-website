import { describe, expect, it } from "vitest";

import { structuredData } from "@/app/structured-data";
import { site } from "@/content/site";
import { members } from "@/content/team";

const URL = "https://example.com";
const KEYWORDS = [
  "https://schema.org",
  "WebSite",
  "Organization",
  "Person",
  URL,
  `${URL}/#team`,
];

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object")
    return Object.values(value).flatMap(strings);
  return [];
}

describe("structuredData", () => {
  it("says nothing that isn't in src/content", () => {
    const facts = new Set(strings([site, members]));
    const claims = strings(structuredData(URL)).filter(
      (text) => !KEYWORDS.includes(text),
    );
    expect(claims.length).toBeGreaterThan(0);
    expect(claims.filter((text) => !facts.has(text))).toEqual([]);
  });

  it("describes the website and the team with all five members", () => {
    expect(members).toHaveLength(5);
    expect(structuredData(URL)).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        expect.objectContaining({
          "@type": "WebSite",
          name: site.name,
          url: URL,
        }),
        expect.objectContaining({
          "@type": "Organization",
          name: site.name,
          description: site.description,
          url: URL,
          member: members.map(({ name, job, linkedin }) => ({
            "@type": "Person",
            name,
            description: job,
            sameAs: linkedin,
          })),
        }),
      ],
    });
  });
});
