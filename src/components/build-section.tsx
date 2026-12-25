import { HeadingLines } from "@/components/hero";
import type { Build } from "@/content/types";

export function BuildSection({ build, id }: { build: Build; id?: string }) {
  return (
    <section className="scene build" id={id}>
      <div className="hold">
        <div className="copy">
          <h2>
            <HeadingLines lines={build.problem} />
          </h2>
          <p className="lead">
            <strong>{build.name}.</strong> {build.what}
          </p>
          <div className="result">
            <h3>{build.result}</h3>
            <p>{build.event}</p>
          </div>
          {(build.demoUrl || build.codeUrl) && (
            <p className="links">
              {build.demoUrl && <a href={build.demoUrl}>Watch the demo</a>}
              {build.codeUrl && <a href={build.codeUrl}>Read the code</a>}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
