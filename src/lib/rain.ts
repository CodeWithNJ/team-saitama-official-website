import { clamp } from "@/lib/math";

/** Where the rain's filter and gain should head for a stage and switch. */
export type RainTarget = { frequency: number; gain: number };

/** Length, in seconds, of the looping rain buffer. */
export const RAIN_LOOP_SECONDS = 4;
/** The loop's first this many samples cross-fade with its last, so it has no click. */
export const RAIN_FADE_SAMPLES = 4000;
/** The sound re-targets only when `s` moves more than this. */
export const RAIN_STAGE_STEP = 0.08;
/** Time constant, in seconds, of the low-pass filter's moves. */
export const RAIN_FILTER_TIME = 0.5;
/** Time constant, in seconds, of the gain's moves. */
export const RAIN_GAIN_TIME = 0.4;

// Noise, as in the reference.

/** Share of the white noise in each sample. */
const WHITE_LEVEL = 0.16;
/** How much of the low-passed noise each sample keeps from the one before. */
const RUMBLE_KEEP = 0.97;
/** How much of each new white sample goes into the low-passed noise. */
const RUMBLE_TAKE = 0.03;
/** Share of the low-passed noise in each sample. */
const RUMBLE_LEVEL = 1.6;
/** A sample gets a drop when `random()` is above this. */
const DROP_CHANCE = 0.9994;
/** Peak-to-peak size of a drop. */
const DROP_SIZE = 0.9;

// Scene, as in the reference.

/** How far indoors each scene is, by `Math.round(s)`: facade to sunrise. */
const INDOOR = [0, 1, 0.35, 1, 1, 0] as const;
/** Scenes above this count as indoors. */
const INDOOR_THRESHOLD = 0.5;
/** Low-pass cut-off, in hertz, indoors: duller through the walls. */
const INDOOR_FREQUENCY = 620;
/** Low-pass cut-off, in hertz, outdoors. */
const OUTDOOR_FREQUENCY = 3600;
/** Past this `s` it is sunrise and the rain is almost silent. */
const SUNRISE_STAGE = 4.4;
const SUNRISE_GAIN = 0.02;
const INDOOR_GAIN = 0.2;
const OUTDOOR_GAIN = 0.13;

/**
 * Fills one channel with looping rain: white noise, a low-passed copy of it
 * and rare drops, with the start cross-faded into the tail.
 *
 * `channel` is normally `sampleRate * RAIN_LOOP_SECONDS` samples long. The
 * loop should end `RAIN_FADE_SAMPLES` before the end of the buffer, so it
 * jumps back to a start that already matches what would have followed.
 * `sampleRate` is the rate the channel will play at; the fill itself only
 * counts samples.
 */
export function fillRainNoise(
  channel: Float32Array,
  sampleRate: number,
  random: () => number = Math.random,
): void {
  const length = channel.length;
  let rumble = 0;
  for (let n = 0; n < length; n++) {
    const white = random() * 2 - 1;
    rumble = rumble * RUMBLE_KEEP + white * RUMBLE_TAKE;
    const drop = random() > DROP_CHANCE ? (random() - 0.5) * DROP_SIZE : 0;
    channel[n] = white * WHITE_LEVEL + rumble * RUMBLE_LEVEL + drop;
  }

  const fade = RAIN_FADE_SAMPLES;
  for (let n = 0; n < fade; n++) {
    channel[n] =
      channel[n] * (n / fade) + channel[length - fade + n] * (1 - n / fade);
  }
}

/** The filter cut-off and gain the rain heads for at stage `s`. */
export function rainTarget(s: number, on: boolean): RainTarget {
  const indoor = INDOOR[clamp(Math.round(s), 0, INDOOR.length - 1)];
  const inside = indoor > INDOOR_THRESHOLD;
  const frequency = inside ? INDOOR_FREQUENCY : OUTDOOR_FREQUENCY;
  let gain = 0;
  if (on) {
    gain =
      s > SUNRISE_STAGE ? SUNRISE_GAIN : inside ? INDOOR_GAIN : OUTDOOR_GAIN;
  }
  return { frequency, gain };
}
