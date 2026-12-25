import type { Build } from "@/content/types";

export const builds: readonly Build[] = [
  {
    id: "bolo",
    problem: ["The streetlight is out.", "Nobody wants to", "fill in a form."],
    name: "Bolo Shikayat",
    what: "Say what is wrong in Hindi and it becomes a proper civic complaint.",
    result: "Shortlisted for the grand finale",
    event:
      "India Runs on Voice, by Scaler and Wispr Flow. We cleared every round, but could not travel to the final in Bengaluru.",
  },
  {
    id: "oncall",
    problem: [
      "It is 3 am, the servers",
      "are down and you are",
      "half asleep.",
    ],
    name: "OnCall Voice SRE",
    what: "Talks an engineer through a Kubernetes failure in Hinglish, step by step.",
    result: "13th of more than 180 teams",
    event:
      "Infer-a-Thon, by Superlinked and Geek Room. The top 12 went to the final.",
  },
];
