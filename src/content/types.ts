export type Member = {
  id: string;
  name: string;
  /** Short name on windows, chairs and the member picker. */
  shortName: string;
  /** Only set when the person has a role in the team itself. */
  teamRole?: string;
  job: string;
  headline: string;
  detail: string;
  linkedin: string;
};

export type Build = {
  id: string;
  /** The problem, as the lines of the section heading. */
  problem: readonly string[];
  name: string;
  what: string;
  result: string;
  event: string;
  demoUrl?: string;
  codeUrl?: string;
};

export type Problem = {
  id: string;
  title: string;
  text: string;
  builtBy: string;
};
