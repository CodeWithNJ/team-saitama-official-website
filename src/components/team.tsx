import { HeadingLines } from "@/components/hero";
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

export function Team() {
  return (
    <section className="scene people" id="team">
      <div className="hold">
        <div className="intro">
          <h2>
            <HeadingLines lines={site.team.lines} />
          </h2>
        </div>
        {members.map((member) => (
          <MemberProfile key={member.id} member={member} />
        ))}
      </div>
    </section>
  );
}
