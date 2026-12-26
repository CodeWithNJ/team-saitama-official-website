export const site = {
  name: "SaiTama",
  title: "SaiTama hackathon team",
  description:
    "We are five full-stack engineers who enter hackathons together, and we will take a problem from any field.",
  hero: {
    lines: ["Everyone else", "has gone home."],
    text: "Five lights are still on. We are five full-stack engineers who enter hackathons together, and we will take a problem from any field.",
  },
  team: { lines: ["One desk.", "Nobody has just one job."] },
  problems: { lines: ["Same five people.", "Any problem."] },
  contact: {
    quote: ["Even when we lose,", "we want to lose as finalists."],
    by: "Keshav Jha, team leader",
    text: "Running a hackathon, or stuck on something that should be easier? Tell us about it.",
    action: "Message Keshav on LinkedIn",
  },
  notFound: {
    title: "Page not found",
    lines: ["This window", "is dark."],
    text: "There is no page at this address.",
    action: "Go to the home page",
  },
} as const;
