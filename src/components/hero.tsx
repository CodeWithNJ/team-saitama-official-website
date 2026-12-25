import { site } from "@/content/site";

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
          <p>
            <HeadingLines lines={site.hero.lines} />
          </p>
          <p>{site.hero.text}</p>
        </div>
      </div>
    </section>
  );
}
