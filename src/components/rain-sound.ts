import {
  fillRainNoise,
  RAIN_FADE_SAMPLES,
  RAIN_FILTER_TIME,
  RAIN_GAIN_TIME,
  RAIN_LOOP_SECONDS,
  RAIN_STAGE_STEP,
  rainTarget,
} from "@/lib/rain";

export type RainSound = {
  /** Resumes the context, then re-targets the filter and gain. */
  toggle(on: boolean): void;
  /** Follows the story; ignores moves of RAIN_STAGE_STEP or less. */
  at(s: number): void;
  /** Silences, stops and closes the context. Safe to call twice. */
  stop(): void;
};

type AudioWindow = typeof window & { webkitAudioContext?: typeof AudioContext };

function audioContextClass(): typeof AudioContext {
  const audioWindow: AudioWindow = window;
  const Context = audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
  if (!Context) throw new Error("Web Audio is not available");
  return Context;
}

const ignore = () => {};

/**
 * Builds the rain: a looping buffer of generated noise through a low-pass
 * filter and a gain that starts silent. Call it from a user gesture.
 */
export function createRain(): RainSound {
  const Context = audioContextClass();
  const ctx = new Context();

  const length = ctx.sampleRate * RAIN_LOOP_SECONDS;
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    fillRainNoise(buffer.getChannelData(c), ctx.sampleRate);
  }

  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  source.loopEnd = RAIN_LOOP_SECONDS - RAIN_FADE_SAMPLES / ctx.sampleRate;
  filter.type = "lowpass";
  filter.frequency.value = 3000;
  gain.gain.value = 0;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();

  let on = false;
  let s = 0;
  let stopped = false;

  // After construction every change eases in, so nothing clicks or jumps.
  const apply = () => {
    const t = ctx.currentTime;
    const target = rainTarget(s, on);
    filter.frequency.setTargetAtTime(target.frequency, t, RAIN_FILTER_TIME);
    gain.gain.setTargetAtTime(target.gain, t, RAIN_GAIN_TIME);
  };

  return {
    toggle(next) {
      if (stopped) return;
      on = next;
      ctx.resume().catch(ignore);
      apply();
    },
    at(next) {
      if (stopped || Math.abs(next - s) <= RAIN_STAGE_STEP) return;
      s = next;
      apply();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      gain.gain.setTargetAtTime(0, ctx.currentTime, RAIN_GAIN_TIME);
      source.stop();
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      ctx.close().catch(ignore);
    },
  };
}
