import { RevealHeading } from "@/components/reveal-heading";
import { site } from "@/content/site";
import { HERO_HEADING_DELAY } from "@/lib/motion";

/** Lines of a heading. The trailing space keeps them apart when read as text. */
export function HeadingLines({ lines }: { lines: readonly string[] }) {
  return lines.map((line) => (
    <span className="mask" key={line}>
      <span>{line}</span>{" "}
    </span>
  ));
}

export function Hero() {
  return (
    <section className="scene hero" id="top">
      <div className="hold">
        <h1>{site.name}</h1>
        <div className="foot">
          <RevealHeading
            as="p"
            lines={site.hero.lines}
            delay={HERO_HEADING_DELAY}
          />
          <p>{site.hero.text}</p>
        </div>
      </div>
    </section>
  );
}
