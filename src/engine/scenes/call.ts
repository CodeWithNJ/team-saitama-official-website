// The call scene: someone at a desk at 3 am on the phone, with a failing system on
// the laptop behind it (slot 3).
// The shader is copied exactly from the design. Shader text is the design: don't edit it.
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Camera, Layout, Scene } from "@/engine/types";
import { clamp } from "@/lib/math";

/** `l1`: the painting, rain at the window, the voice on the phone, and the container that recovers. */
const CALL =
  SHADER_HEADER +
  CRISP +
  `
uniform sampler2D t_call; uniform vec3 cam; uniform float q, tall;
void main(){
  float asp = R.x / R.y; vec2 v = vec2(uv.x - .5, .5 - uv.y), p = cam.xy + v * vec2(asp, 1.) * cam.z * (1.02 - .03 * q); vec2 near = p + M * 7. * smoothstep(300., 1100., p.y); vec2 u = near / 1254.; vec3 c = crisp(t_call, u, .5); float blue = smoothstep(.03, .13, c.b - c.r) * smoothstep(660., 560., p.y) * smoothstep(250., 330., p.x);
  c += blue * (rain(p * vec2(1., -1.) / 620., 60., 2., 3.) * vec3(.17, .22, .34) * .8 + flash * vec3(.25, .32, .5) * (.3 + c * 1.6)); float warm = smoothstep(.15, .5, c.r - c.b); c *= 1. + warm * .07 * (sin(T * 1.9) * .5 + sin(T * 5.1) * .3);
  // the voice on the line: speech comes in phrases, with breaths between them
  { vec2 w = near - vec2(767., 607.); float ca = cos(.132), sa = sin(.132); w = vec2(w.x * ca - w.y * sa, w.x * sa + w.y * ca); float bw = 6.6, id = floor(w.x / bw + .5), x = w.x - id * bw; float e = id / 14.; if(abs(e) <= 1.){ float ph = T * 1.15 + 3., talk = smoothstep(.18, .5, ns(vec2(ph * .75, 4.))), a = ns(vec2(id * .55 + T * 5.2, 2.)) * ns(vec2(id * .23 - T * 2.6, 8.)) * 2.2; float ht = 2. + 52. * talk * a * exp(-e * e * 2.4); float d = max(abs(x) - 1.35, abs(w.y) - ht); vec3 k = vec3(1., .60, .16); c += k * fill(d, .8) + k * .30 * exp(-max(d, 0.) * .22) * smoothstep(1.05, .8, abs(e)); } }
  // the failing container on the laptop, then the moment it recovers
  { vec2 a = near - vec2(347., 690.); float in_ = smoothstep(34., 26., length(a * vec2(1., 1.2))); float ok = smoothstep(.50, .62, q); float pl = .5 + .5 * sin(T * 5.); c = mix(c, mix(c * (1. + pl * .8), c.bgr * vec3(.6, 1.05, 1.1), ok), in_); c += mix(vec3(1., .42, .10) * pl, vec3(.15, .55, .8) * .6, ok) * .20 * exp(-dot(a, a) / 1500.); float fl = fract(T * .5), link = smoothstep(4., 1., abs(near.y - 728.)) * step(284., near.x) * step(near.x, 426.); c += ok * link * vec3(.3, .7, 1.) * exp(-pow((abs(near.x - 355.) - fl * 80.) / 12., 2.)); }
  { vec2 s = p - vec2(125., 800.); float up = -s.y; float w = s.x - sin(up * .03 - T * 1.1) * 13. * smoothstep(0., 90., up) - (fbm(vec2(up * .02 - T * .5, 3.)) - .5) * 34.; c += vec3(.85, .62, .42) * .15 * exp(-pow(w / (9. + up * .13), 2.)) * smoothstep(0., 25., up) * smoothstep(150., 40., up); }
  vec3 bg = vec3(.020, .032, .058); float e = smoothstep(6., 330., p.x) * step(p.x, 1254.); if(tall > .5) e = smoothstep(1254., 1010., p.y) * smoothstep(-90., 60., p.y); c = mix(bg, c, e); if(tall > .5) c *= 1. - .62 * smoothstep(.50, .30, uv.y); if(tall < .5){ c *= 1. - .55 * smoothstep(.52, .10, uv.x); c = mix(c, bg, smoothstep(1180., 1254., p.y) * .6); } o = vec4(c * (1. - .35 * dot(v, v)), 1.);
}`;

/** Width and height of the painting in pixels. */
const PAINTING = 1254;
/** Height in view in the wide layout, as a part of the painting. */
const WIDE_HEIGHT = 0.86;
/** The shader multiplies the height in view by this at `q` 0, and by less later. */
const WIDEST_ZOOM = 1.02;

/** Where the scene looks, in pixels of the painting, y down; z is the height in view. */
export function callCamera({ a, tall }: Layout): Camera {
  if (tall) {
    const z = Math.min(1.62, 0.97 / a);
    const half = (z * a) / 2;
    return {
      x: clamp(0.54, half + 0.01, 0.99 - half) * PAINTING,
      y: (z / 2 - (z / 1.62) * 0.07) * PAINTING,
      z: z * PAINTING,
    };
  }
  const x = a > 1.2 ? 0.985 - 0.43 * a : 0.55;
  // Not in the design: its view runs past the painting's right edge in some
  // windows and shows a dark strip there. This stops the view at the edge.
  const limit = 1 - (WIDE_HEIGHT * WIDEST_ZOOM * a) / 2;
  return {
    x: Math.min(x, limit) * PAINTING,
    y: 0.47 * PAINTING,
    z: WIDE_HEIGHT * PAINTING,
  };
}

export const call: Scene = {
  name: "call",
  fragment: CALL,
  textures: ["call"],
  create({ gl, still }) {
    return {
      draw(uniforms, { q, layout }) {
        const at = (name: string) => uniforms[name] ?? null;
        const cam = callCamera(layout);
        gl.uniform3f(at("cam"), cam.x, cam.y, cam.z);
        // The container recovers between 0.50 and 0.62. It depends on nothing
        // else, so scrolling back makes it fail again.
        gl.uniform1f(at("q"), still ? 1 : q[3]);
        gl.uniform1f(at("tall"), layout.tall ? 1 : 0);
      },
      // Nothing of its own: the engine owns the program and the painting.
      dispose() {},
    };
  },
};
