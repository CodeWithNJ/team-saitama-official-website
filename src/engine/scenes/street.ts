// The street scene: a rainy road where the nearest lamp is broken until the story
// mends it (slot 2).
// The shader is copied exactly from the design. Shader text is the design: don't edit it.
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Scene } from "@/engine/types";

/** `c1`: the skyline and its reflection, five street lamps, passing cars, and rain. */
const STREET =
  SHADER_HEADER +
  CRISP +
  `
uniform sampler2D t_call; uniform float fix, tall;
// skyline from the call painting; the road beneath it is its reflection on wet tar
vec3 far(vec2 p, float lod){ vec2 u = vec2(clamp(.265 + (p.x + .95) * .285, .262, .815), clamp(.302 - p.y * .285, .03, .305)); vec3 c = textureLod(t_call, u, lod).rgb; return c; }
float pole(vec2 q, float s, out vec2 head){ head = vec2(-.23, 1.0) * s; float d = max(abs(q.x) - .009 * s * (1.25 - .5 * q.y / s), max(-q.y, q.y - .92 * s)); vec2 a = q - vec2(-.10, .92) * s; float arm = abs(length(a / vec2(1., .72)) - .10 * s) - .006 * s; arm = max(arm, -a.y); arm = max(arm, -(a.x + .10 * s) - .0 ); float bar = box(q - vec2(-.16, .992) * s, vec2(.06, .006) * s); float hd = box(q - vec2(-.225, .985) * s, vec2(.052, .010) * s) - .004 * s; float base = box(q - vec2(0., .03) * s, vec2(.018, .03) * s); return min(min(d, base), min(max(arm, -(q.x + .11 * s)), min(bar, hd))); }
void main(){
  float asp = R.x / R.y; vec2 p = (uv - .5) * vec2(asp, 1.) * (tall > .5 ? 1.25 : 1.); p.y -= tall > .5 ? .24 : .02; p += M * vec2(.008, -.004); float hz = 0.;
  float ax = tall > .5 ? .22 : .60; float mend = fix > .42 ? (fix < .60 ? step(.5, fract(sin(floor(fix * 90.)) * 4375.)) * .8 : 1.) : 0.; mend *= smoothstep(.41, .47, fix);
  vec3 c; float y = p.y - hz; if(y > 0.){ c = far(vec2(p.x - (tall > .5 ? -.2 : .1), y - .16), .6); c = mix(c, vec3(.040, .065, .125), smoothstep(.62, 1., y)); c += flash * vec3(.2, .26, .4) * (.3 + c * 2.) * .8; }
  else { float z = .055 / max(.004, -y), rip = fbm(vec2(p.x * z * 5., z * 7.)) - .5; vec2 q = vec2(p.x + rip * .035 + (fbm(vec2(p.x * 40., y * 7. )) - .5) * .02, -y * .95 + rip * .035); vec3 m = far(vec2(q.x - (tall > .5 ? -.2 : .1), q.y * 1.0 - .15), 2.6) * .5 + far(vec2(q.x - (tall > .5 ? -.2 : .1), q.y * .5 - .1), 4.2) * .55; float wetp = smoothstep(.30, .62, fbm(vec2(p.x * z * 2.2 + 4., z * 2.6))); c = m * (.55 + .75 * wetp) + vec3(.012, .018, .032); float lane = smoothstep(.0055, .003, abs(p.x * z * .12 + .035 - .0) ) * step(.45, fract(z * .8)); c += lane * .09; }
  // four lamps work. the near one does not
  vec3 warm = vec3(1., .60, .22); vec2 h; for(int i = 4; i >= 0; i--){ float f = float(i), s = (tall > .5 ? .66 : .76) / (1. + f * .95), x = ax - (tall > .5 ? .30 : .42) * (1. - 1. / (1. + f * .95)) * 1.9, gy = -.40 / (1. + f * 1.05); vec2 q = p - vec2(x, gy); float d = pole(q, s, h); float L = i == 0 ? mend : 1.; vec2 hp = q - h - vec2(0., -.018 * s); float fall = max(0., -hp.y); float cone = smoothstep(.34 * fall + .03 * s, .0, abs(hp.x)) * step(hp.y, 0.) * exp(-fall / s * 1.5); 
    float gr = -y > .0 ? exp(-pow((p.x - x - h.x) / (.055 * s + .12 * max(0., -(p.y - gy))), 2.)) * exp(-max(0., gy - p.y) * 3.2) * step(p.y, gy + .03 * s) : 0.; float pud = exp(-dot((p - vec2(x + h.x, gy)) / (vec2(.30, .055) * s), (p - vec2(x + h.x, gy)) / (vec2(.30, .055) * s)));
    c = mix(c, c * vec3(1.1, .80, .52), clamp(L * (cone * 1.4 + gr * .8 + pud), 0., 1.)); c += warm * L * (cone * .42 * (.7 + .5 * rain(p * vec2(1., 1.) + f, 80., 2.4, 3.2)) + .0016 * s / (dot(hp, hp) + .0006 * s) + gr * .34 * (.6 + .6 * fbm(vec2(p.x * 30., p.y * 90.))) + pud * .42);
    vec3 metal = mix(vec3(.022, .030, .050), vec3(.10, .07, .05), L * .7) + .03 * step(0., q.x) ; c = mix(c, metal, fill(d, .9 / R.y)); float bulb = box(hp - vec2(0., .006 * s), vec2(.044, .011) * s); c = mix(c, mix(vec3(.05, .06, .08), vec3(1., .86, .56), L), fill(bulb, .9 / R.y)); }
  // cars passing on the far road
  for(int i = 0; i < 4; i++){ float f = float(i), dir = mod(f, 2.) < .5 ? 1. : -1.; float x = (fract(T * (.030 + f * .007) + f * .29) * 3.4 - 1.7) * dir, yy = -.030 - f * .010; vec2 q = p - vec2(x, yy); vec3 k = dir > 0. ? vec3(1., .16, .09) : vec3(1., .93, .78); float s = .006 + f * .0015; c += k * (.00006 / (dot(q, q) + .00005) + .00006 / (dot(q - vec2(.022, 0.), q - vec2(.022, 0.)) + .00005)) * .55; c += k * .20 * exp(-pow(q.x / .016, 2.)) * exp(q.y * 13.) * step(q.y, 0.); }
  c += rain(p, 90., 2.4, 3.3) * vec3(.13, .17, .25) * .6; float sl = tall > .5 ? smoothstep(.50, .22, uv.y) : smoothstep(.62, .05, uv.x) * .85; c *= 1. - .66 * sl; c *= mix(.42, 1., smoothstep(1., .80, uv.y)); o = vec4(c, 1.);
}`;

export const street: Scene = {
  name: "street",
  fragment: STREET,
  // The skyline is part of the phone call painting.
  textures: ["call"],
  create({ gl, still }) {
    return {
      draw(uniforms, { q, layout }) {
        const at = (name: string) => uniforms[name] ?? null;
        // The near lamp flickers on just after 0.42 and stays on. It depends on
        // nothing else, so scrolling back puts it out again.
        gl.uniform1f(at("fix"), still ? 1 : q[2]);
        gl.uniform1f(at("tall"), layout.tall ? 1 : 0);
      },
      // Nothing of its own: the engine owns the program and the painting.
      dispose() {},
    };
  },
};
