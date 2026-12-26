// The desk scene: an open notebook at the end of the night, and the pencil that
// sketches the chosen problem in it (slot 4).
// The shader is copied exactly from the design. Shader text is the design: don't edit it.
import { PAGE_MATRICES, createNotebook } from "@/engine/notebook";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Camera, Layout, Scene } from "@/engine/types";

/** `u1`: the painted desk, ink on the two pages, and the pencil with its shadow. */
const DESK =
  SHADER_HEADER +
  CRISP +
  `
uniform sampler2D t_desk, t_ink, t_pencil; uniform vec3 cam, tip; uniform mat3 pageL, pageR; uniform float tall;
float inkAt(vec2 p){ vec3 a = pageL * vec3(p, 1.), b = pageR * vec3(p, 1.); a.xy /= a.z; b.xy /= b.z; float s = 0.; if(a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) s = texture(t_ink, vec2(a.x * .5, a.y)).r; if(b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) s = max(s, texture(t_ink, vec2(.5 + b.x * .5, b.y)).r); return s; }
vec4 pencil(vec2 p){ float a = -.10 * tip.z; vec2 q = p - tip.xy; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) + vec2(9., 101.); if(q.x < 0. || q.y < 0. || q.x > 436. || q.y > 110.) return vec4(0.); return texture(t_pencil, q / vec2(436., 110.)); }
void main(){
  float asp = R.x / R.y; vec2 v = vec2(uv.x - .5, .5 - uv.y), p = cam.xy + v * vec2(asp, 1.) * cam.z; p += M * vec2(5., 3.) * smoothstep(0., 594., p.y); vec2 u = p / vec2(1254., 594.); vec3 c = crisp(t_desk, u, .5); float gr = ns(p * 1.3) * .5 + ns(p * vec2(.7, 2.3)) * .5; c = mix(c, c * vec3(.17, .145, .16), clamp(inkAt(p) * (.95 + .6 * gr), 0., .95));
  float sh = pencil(p - vec2(7., 10.) * (1. + tip.z * 2.)).a; c *= 1. - .42 * sh; vec4 pn = pencil(p); c = mix(c, pn.rgb, pn.a); float fl = sin(T * 1.9) * .5 + sin(T * 5.1) * .3; c *= 1. + .035 * fl;
  { vec2 s = p - vec2(458., 6.); float up = -s.y + 30.; float w = s.x - sin(up * .03 - T * 1.1) * 14. - (fbm(vec2(up * .02 - T * .5, 3.)) - .5) * 40.; c += vec3(.85, .62, .42) * .10 * exp(-pow(w / 16., 2.)) * smoothstep(0., 30., up) * smoothstep(160., 40., up); }
  c *= mix(.40, .94, exp(-dot((p - vec2(640., 330.)) / vec2(620., 330.), (p - vec2(640., 330.)) / vec2(620., 330.)))); vec3 bg = vec3(.034, .024, .026); c = mix(bg, c, smoothstep(-10., 235., p.y) * smoothstep(-10., 250., p.x) * smoothstep(1264., 1010., p.x)); c *= 1. - .25 * smoothstep(560., 600., p.y); o = vec4(c, 1.);
}`;

/** Where the scene looks, in pixels of the painting, y down; z is the height in view. */
export function deskCamera({ a, tall }: Layout): Camera {
  const z = tall ? 860 / a : Math.max(1240 / a, 800);
  return { x: tall ? 650 : 627, y: 590 - z / 2, z };
}

export const desk: Scene = {
  name: "desk",
  fragment: DESK,
  // `ink` stays last. The engine binds these in order just before `draw`, which
  // leaves the last one's unit active, so the upload in `draw` lands on its own unit.
  textures: ["desk", "pencil", "ink"],
  create({ gl, still, setTexture }) {
    const notebook = createNotebook(document, still);
    const upload = (): void => setTexture("ink", notebook.canvas, false);
    // Blank pages at once, so the texture always exists.
    upload();

    return {
      draw(uniforms, { time, layout }) {
        if (notebook.step(time)) upload();
        const [tipX, tipY, lift] = notebook.tip(time);
        const cam = deskCamera(layout);
        const at = (name: string) => uniforms[name] ?? null;
        gl.uniform3f(at("cam"), cam.x, cam.y, cam.z);
        gl.uniform3f(at("tip"), tipX, tipY, lift);
        gl.uniformMatrix3fv(at("pageL"), false, PAGE_MATRICES[0]);
        gl.uniformMatrix3fv(at("pageR"), false, PAGE_MATRICES[1]);
        // The shader declares this but doesn't use it. The design sets it too.
        gl.uniform1f(at("tall"), layout.tall ? 1 : 0);
      },
      sketch(index, time) {
        notebook.start(index, time);
      },
      // Nothing of its own: the engine owns the program and the textures.
      dispose() {},
    };
  },
};
