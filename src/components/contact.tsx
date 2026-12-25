import { Quote } from "@/components/quote";
import { site } from "@/content/site";
import { members } from "@/content/team";

export function Contact() {
  const leader = members.find((member) => member.teamRole);

  return (
    <section className="scene end" id="contact">
      <div className="hold">
        <Quote lines={site.contact.quote} by={site.contact.by} />
        <div className="foot">
          <p>{site.contact.text}</p>
          {leader && (
            <a
              className="btn"
              href={leader.linkedin}
              target="_blank"
              rel="noreferrer"
            >
              {site.contact.action}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
