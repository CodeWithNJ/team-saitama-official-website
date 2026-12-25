import { HeadingLines } from "@/components/hero";
import { MemberList } from "@/components/member-list";
import { RevealHeading } from "@/components/reveal-heading";
import { TeamStage } from "@/components/team-stage";
import { site } from "@/content/site";
import { members } from "@/content/team";
import type { Member } from "@/content/types";

function MemberProfile({ member }: { member: Member }) {
  const names = member.name.split(" ");

  return (
    <article>
      <h3>
        <HeadingLines lines={names} />
      </h3>
      <div>
        <p className="now">
          {member.teamRole && `${member.teamRole}. `}
          {member.job}
        </p>
        <p className="lead">{member.headline}</p>
        <p>{member.detail}</p>
        <a href={member.linkedin} target="_blank" rel="noreferrer">
          {`See ${names.slice(0, -1).join(" ")} on LinkedIn`}
        </a>
      </div>
    </article>
  );
}

/**
 * The team: the heading, then each member in turn. Everything is in the
 * server HTML; `TeamStage` picks what shows once JavaScript runs.
 */
export function Team() {
  return (
    <section className="scene people" id="team">
      <TeamStage>
        <div className="intro">
          <RevealHeading lines={site.team.lines} />
        </div>
        {members.map((member) => (
          <MemberProfile key={member.id} member={member} />
        ))}
        <MemberList names={members.map((member) => member.shortName)} />
      </TeamStage>
    </section>
  );
}
