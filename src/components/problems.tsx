import { HeadingLines } from "@/components/hero";
import { ProblemPicker } from "@/components/problem-picker";
import { problems } from "@/content/problems";
import { site } from "@/content/site";

export function Problems() {
  return (
    <section className="scene any" id="problems">
      <div className="hold">
        <div className="copy">
          <h2>
            <HeadingLines lines={site.problems.lines} />
          </h2>
          <ProblemPicker problems={problems} />
          <noscript>
            <style>{`.any .what[hidden] { display: block; }`}</style>
          </noscript>
        </div>
      </div>
    </section>
  );
}
