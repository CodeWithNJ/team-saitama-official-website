// Not in the design: the `canvas.plain` gradient, drawn for any slot whose
// scene isn't registered yet. Goes away in spec 008.
import { SHADER_HEADER } from "@/engine/shaders/common";

/** linear-gradient(#0a1424, #1a2440 60%, #3a2a2c), top to bottom. */
export const PLACEHOLDER =
  SHADER_HEADER +
  `
void main(){ float t = 1. - uv.y; vec3 a = vec3(10., 20., 36.) / 255., b = vec3(26., 36., 64.) / 255., c = vec3(58., 42., 44.) / 255.;
  o = vec4(t < .6 ? mix(a, b, t / .6) : mix(b, c, (t - .6) / .4), 1.); }
`;
