import { ProblemPicker } from "@/components/problem-picker";
import { RevealHeading } from "@/components/reveal-heading";
import { problems } from "@/content/problems";
import { site } from "@/content/site";

export function Problems() {
  return (
    <section className="scene any" id="problems">
      <div className="hold">
        <div className="copy">
          <RevealHeading lines={site.problems.lines} />
          <ProblemPicker problems={problems} />
          <noscript>
            <style>{`.any .what[hidden] { display: block; }`}</style>
          </noscript>
        </div>
      </div>
    </section>
  );
}
