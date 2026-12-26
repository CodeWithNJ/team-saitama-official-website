import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { metadata as layoutMetadata } from "@/app/layout";
import Home, { metadata as pageMetadata } from "@/app/page";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { structuredData } from "@/app/structured-data";
import { site } from "@/content/site";

// Before the imports above, because the site URL is read when they load.
vi.hoisted(() => vi.stubEnv("SITE_URL", "https://example.com"));

// Next.js replaces this call at build time; outside a build it doesn't exist.
vi.mock("next/font/local", () => ({ default: () => ({ variable: "font" }) }));

vi.mock("@/app/structured-data", async (importOriginal) => {
  const original = await importOriginal<{
    structuredData: (url: string) => object;
  }>();
  return { structuredData: vi.fn(original.structuredData) };
});

function jsonLdScripts() {
  const page = document.createElement("div");
  page.innerHTML = renderToString(createElement(Home));
  return [...page.querySelectorAll('script[type="application/ld+json"]')];
}

describe("robots.txt", () => {
  it("allows everything and points to the sitemap on the site URL", () => {
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/" },
      sitemap: "https://example.com/sitemap.xml",
    });
  });
});

describe("sitemap.xml", () => {
  it("lists the one page, without a date", () => {
    expect(sitemap()).toEqual([{ url: "https://example.com" }]);
  });
});

describe("metadata", () => {
  it("sets the site URL, title, description and large card for every page", () => {
    expect(String(layoutMetadata.metadataBase)).toBe("https://example.com/");
    expect(layoutMetadata).toMatchObject({
      title: site.title,
      description: site.description,
      twitter: { card: "summary_large_image" },
    });
  });

  it("claims the home address on the home page only", () => {
    expect(pageMetadata.alternates?.canonical).toBe("/");
    expect(pageMetadata.openGraph).toEqual({
      type: "website",
      url: "/",
      siteName: site.name,
      title: site.title,
      description: site.description,
    });
    expect(layoutMetadata).not.toHaveProperty("alternates");
    expect(layoutMetadata).not.toHaveProperty("openGraph");
  });

  it("leaves images and icons to the image files", () => {
    for (const metadata of [layoutMetadata, pageMetadata]) {
      expect(metadata).not.toHaveProperty("icons");
      expect(metadata.openGraph ?? {}).not.toHaveProperty("images");
      expect(metadata.twitter ?? {}).not.toHaveProperty("images");
    }
  });
});

describe("structured data on the home page", () => {
  it("is in the server HTML, for the site URL", () => {
    const scripts = jsonLdScripts();
    expect(scripts).toHaveLength(1);
    expect(JSON.parse(scripts[0].textContent)).toEqual(
      structuredData("https://example.com"),
    );
  });

  it("can't close its own script tag", () => {
    const hostile = { name: "</script><b>out</b>" };
    vi.mocked(structuredData).mockReturnValueOnce(hostile);
    const [script] = jsonLdScripts();
    expect(script.textContent).not.toContain("<");
    expect(JSON.parse(script.textContent)).toEqual(hostile);
  });
});
