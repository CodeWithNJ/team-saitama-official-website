import { site } from "@/content/site";
import { members } from "@/content/team";

/** JSON-LD for search engines. Every fact comes from `src/content`. */
export function structuredData(url: string): object {
  const teamId = `${url}/#team`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: site.name,
        url,
        publisher: { "@id": teamId },
      },
      {
        "@type": "Organization",
        "@id": teamId,
        name: site.name,
        description: site.description,
        url,
        member: members.map(({ name, job, linkedin }) => ({
          "@type": "Person",
          name,
          // Not `jobTitle`: the job line includes the employer.
          description: job,
          sameAs: linkedin,
        })),
      },
    ],
  };
}
