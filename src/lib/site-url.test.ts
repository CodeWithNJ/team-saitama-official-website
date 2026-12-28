import { describe, expect, it } from "vitest";

import { resolveSiteUrl } from "@/lib/site-url";

describe("resolveSiteUrl", () => {
  it("uses SITE_URL", () => {
    expect(resolveSiteUrl({ SITE_URL: "https://example.com" })).toBe(
      "https://example.com",
    );
  });

  it("falls back to localhost when nothing is set", () => {
    expect(resolveSiteUrl({})).toBe("http://localhost:3000");
  });

  it("treats an empty variable as unset", () => {
    expect(resolveSiteUrl({ SITE_URL: "" })).toBe("http://localhost:3000");
  });

  it.each([
    ["https://example.com/", "https://example.com"],
    ["https://example.com/some/path?a=1#top", "https://example.com"],
    ["http://localhost:4000/", "http://localhost:4000"],
  ])("keeps only the origin of %s", (value, origin) => {
    expect(resolveSiteUrl({ SITE_URL: value })).toBe(origin);
  });

  it.each(["example.com", "localhost:3000", "ftp://example.com", "nonsense"])(
    "rejects %s, naming the variable and the value",
    (value) => {
      const resolve = () => resolveSiteUrl({ SITE_URL: value });
      expect(resolve).toThrow("SITE_URL");
      expect(resolve).toThrow(value);
    },
  );
});
