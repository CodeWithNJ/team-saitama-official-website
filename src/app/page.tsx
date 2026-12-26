import type { Metadata } from "next";
import { structuredData } from "@/app/structured-data";
import { BuildSection } from "@/components/build-section";
import { CanvasStage } from "@/components/canvas-stage";
import { ChairNames } from "@/components/chair-names";
import { Contact } from "@/components/contact";
import { Hero } from "@/components/hero";
import { LitWindows } from "@/components/lit-windows";
import { Problems } from "@/components/problems";
import { SiteHeader } from "@/components/site-header";
import { StoryScroll } from "@/components/story-scroll";
import { Team } from "@/components/team";
import { builds } from "@/content/builds";
import { site } from "@/content/site";
import { siteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title: site.title,
    description: site.description,
  },
};

export default function Home() {
  return (
    <>
      <div className="poster" aria-hidden="true" />
      <CanvasStage />
      <SiteHeader />
      <LitWindows />
      <ChairNames />
      <main>
        <Hero />
        <Team />
        {builds.map((build, index) => (
          <BuildSection
            key={build.id}
            id={index === 0 ? "work" : undefined}
            build={build}
          />
        ))}
        <Problems />
        <Contact />
      </main>
      <StoryScroll />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Escaped so that no text can close the script tag.
          __html: JSON.stringify(structuredData(siteUrl)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
    </>
  );
}
