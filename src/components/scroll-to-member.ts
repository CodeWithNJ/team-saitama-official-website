import { memberScrollTop } from "@/lib/story";

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Scrolls the page to member `index` of the team section. */
export function scrollToMember(index: number): void {
  const team = document.getElementById("team");
  if (!team) return;
  const rect = team.getBoundingClientRect();
  window.scrollTo({
    top: memberScrollTop(
      index,
      { top: rect.top + window.scrollY, height: rect.height },
      window.innerHeight,
    ),
    behavior: prefersReducedMotion() ? "instant" : "smooth",
  });
}
