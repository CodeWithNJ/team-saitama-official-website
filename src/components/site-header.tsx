import { site } from "@/content/site";

export function SiteHeader() {
  return (
    <header>
      <a
        className="word"
        href="#top"
        aria-label={`${site.name}, back to the top`}
      >
        {site.name}
      </a>
      <nav aria-label="Main">
        <a href="#team">Team</a>
        <a href="#work">Work</a>
        <a href="#contact">Contact</a>
      </nav>
    </header>
  );
}
