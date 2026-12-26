/** The reference's one easing curve, as a cubic Bézier. */
export const EASE: readonly [number, number, number, number] = [
  0.16, 1, 0.3, 1,
];

// Durations and delays are in seconds unless the name says otherwise.

/** Heading lines rise from this offset. */
export const HEADING_LINE_OFFSET = "108%";
export const HEADING_LINE_DURATION = 1;
export const HEADING_LINE_STAGGER = 0.09;
/** Extra delay on the hero heading. 0 with reduced motion. */
export const HERO_HEADING_DELAY = 0.25;
export const HERO_TEXT_DURATION = 1.2;
export const HERO_TEXT_DELAY = 0.7;

/** The showing member article fades out over this. */
export const MEMBER_OUT_DURATION = 0.18;
/** The team intro fades out over this. */
export const INTRO_OUT_DURATION = 0.2;
/** Each word of a member's name rises over this. */
export const MEMBER_NAME_DURATION = 0.9;
/** Role, line, story and link fade up over this, one after another. */
export const MEMBER_CHILD_DURATION = 0.8;
export const MEMBER_CHILD_STAGGER = 0.07;
/** How far, in pixels, each of those rises. */
export const MEMBER_CHILD_RISE_PX = 18;

export const PROBLEM_OUT_DURATION = 0.12;
export const PROBLEM_IN_DURATION = 0.5;
/** How far, in pixels, a new problem description rises. */
export const PROBLEM_IN_RISE_PX = 8;
export const PROBLEM_ROTATION_MS = 7600;

/** Both underlines slide between items over this. */
export const UNDERLINE_DURATION = 0.6;

export const WORDMARK_FADE_DURATION = 0.5;
export const QUOTE_FADE_DURATION = 0.45;

// Stage ranges, in values of `s`. Both ends are exclusive.

/** The header wordmark shows while `min < s < max`. */
export const WORDMARK_STAGE = { min: 0.3, max: 4.6 } as const;
/** Problems rotate while `min < s < max`. */
export const PROBLEM_ROTATION_STAGE = { min: 3.6, max: 4.4 } as const;
/** The contact quote shows when `s > QUOTE_STAGE`. */
export const QUOTE_STAGE = 4.72;
/** The header turns navy for the sunrise when `s > DAY_STAGE`. */
export const DAY_STAGE = 4.55;
/** The lit windows can be chosen while `s < LIT_STAGE`. */
export const LIT_STAGE = 0.2;
/** The names on the chairs show while `min < s < max`. */
export const CHAIR_STAGE = { min: 0.84, max: 1.6 } as const;
