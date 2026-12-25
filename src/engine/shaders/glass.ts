// Copied exactly from the design. Shader text is the design: don't edit it.
import { SHADER_HEADER } from "@/engine/shaders/common";

/** `d1`: the final pass. Blends two scenes, wet glass, fog, wiping, sunrise. */
export const GLASS =
  SHADER_HEADER +
  `
uniform sampler2D A, B, t_wipe; uniform float k, enter, dawn; uniform vec2 fog, wet;
// water on the pane: beads that sit, and beads that run and leave a clean trail
vec2 run(vec2 u, float t, float s){ u *= s; vec2 g = vec2(6., 1.35), q = u * g; float id = floor(q.x), r = h1(id + s); q.y += t * (.16 + .22 * r) + r * 13.; float iy = floor(q.y), n = h2(vec2(id, iy) + s); vec2 f = fract(q); float slip = .5 + .33 * sin(t * (.7 + n) + n * 20. + .8 * sin(t * (1.3 + n))); float wig = .5 + (n - .5) * .5 + .10 * sin(f.y * 9. + n * 40.) * (1. - f.y); vec2 d = vec2((f.x - wig) / g.x, (f.y - (1. - slip)) / g.y); float m = smoothstep(.020, .006, length(d * vec2(1., .82))) * step(.42, n); float ab = f.y - (1. - slip); float tr = smoothstep(.012, .004, abs(d.x)) * smoothstep(-.01, .06, ab) * smoothstep(1., .55, f.y) * step(.42, n); float bead = smoothstep(.0075, .002, length(vec2(d.x, (fract(f.y * 9.) - .5) / 9. / g.y))) * tr * step(.4, h2(vec2(id, floor(f.y * 9.) + iy * 9.))); return vec2(max(m, bead * .8), tr); }
float beads(vec2 u, float t){ u *= 26.; vec2 i = floor(u), f = fract(u) - .5; float n = h2(i), l = fract(t * .05 + n); vec2 o_ = vec2(h2(i + 7.) - .5, h2(i + 13.) - .5) * .6; return smoothstep(.26 * n + .02, .0, length(f - o_)) * step(.45, n) * smoothstep(0., .1, l) * smoothstep(1., .6, l); }
vec2 water(vec2 u, float a){ vec2 r = run(u, T, 1.) , s = run(u + 3.7, T * 1.1, 1.9); float b = beads(u, T); float h = b * smoothstep(.15, .7, a) + r.x * smoothstep(.1, .5, a) + s.x * smoothstep(.3, .9, a); return vec2(h, max(r.y * smoothstep(.1, .5, a), s.y * smoothstep(.3, .9, a))); }
vec3 soft(sampler2D s, vec2 u, float l){ vec2 e = exp2(l) / R * .6; return (textureLod(s, u + e, l).rgb + textureLod(s, u - e, l).rgb + textureLod(s, u + vec2(e.x, -e.y), l).rgb + textureLod(s, u + vec2(-e.x, e.y), l).rgb) * .25; }
vec3 look(sampler2D s, vec2 u, float l, float g){ vec3 c = l < .05 ? textureLod(s, u, 0.).rgb : soft(s, u, l); vec3 b = soft(s, u, 3.) * .3 + soft(s, u, 4.6) * .4 + soft(s, u, 6.) * .3; b *= smoothstep(.16, .85, lum(b)); return c + b * g * (1. - clamp(c, 0., 1.)); }
void main(){
  float asp = R.x / R.y; vec2 u = vec2(uv.x * asp, uv.y); float mid = sin(3.14159 * clamp(k, 0., 1.));
  // between places a sheet of water comes down the pane; behind it is somewhere else
  float edge = 1.32 - k * 1.64 + (fbm(vec2(u.x * 5., k * 1.5)) - .5) * .34 + .10 * ns(vec2(u.x * 26., 2.)), pass, sheet; if(enter > .5){ pass = smoothstep(.70, .84, k); sheet = 0.; } else { pass = smoothstep(edge - .02, edge + .03, uv.y); sheet = k > 0. ? exp(-abs(uv.y - edge) * 9.) : 0.; }
  float wt = mix(wet.x, wet.y, pass), fg = mix(fog.x, fog.y, pass); if(enter > .5){ float g = smoothstep(.38, .74, k) * smoothstep(1., .80, k); wt = max(wt * (1. - k), g); fg = max(fg, g * .95); } else { wt = max(wt, sheet * .9); fg = max(fg, sheet * .55); }
  vec2 w = vec2(0.); vec2 n = vec2(0.); if(wt > .02){ w = water(u, wt); vec2 e = vec2(.0022, 0.); n = vec2(water(u + e.xy, wt).x - w.x, water(u + e.yx, wt).x - w.x); n *= .11; }
  float wp = texture(t_wipe, vec2(uv.x, 1. - uv.y)).r * step(enter, .5); float l = 5.2 * fg * (1. - max(smoothstep(.05, .4, w.x), w.y * .85)) * (1. - .93 * wp); vec2 s = uv - n * vec2(1. / asp, 1.); if(sheet > .001){ s.y += sheet * .05 * (fbm(vec2(u.x * 14., uv.y * 5. + k * 9.)) - .35); s.x += sheet * .02 * (ns(vec2(u.x * 30., uv.y * 9.)) - .5); }
  float g = mix(.62, .15, dawn); vec3 c = pass > .999 ? look(B, s, l, g) : pass < .001 ? look(A, s, l, g) : mix(look(A, s, l, g), look(B, s, l, g), pass); c += fg * vec3(.020, .028, .042) * (1. - wp) * (1. - w.y); c += sheet * vec3(.05, .07, .10); c += smoothstep(.0, .03, n.y) * .05 * wt;
  // a quiet filmic finish
  c = mix(c, smoothstep(0., 1., c), .22); c += (h2(uv * R + fract(T) * 91.) - .5) * .028; o = vec4(c, 1.);
}`;
