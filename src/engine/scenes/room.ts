// The room scene: five people at one desk, the rainy city and the metro behind
// them (slot 1).
// The shader is copied exactly from the design. Shader text is the design: don't edit it.
import { createClockFace } from "@/engine/clock-face";
import { roomCamera } from "@/engine/layout";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { Scene } from "@/engine/types";

/** `s1`: the city through wet glass, the painted room, and light on one person. */
const ROOM =
  SHADER_HEADER +
  CRISP +
  `
uniform sampler2D t_city, t_room, t_train, t_face; uniform vec3 cam; uniform float who, focus, side, lamp[5];
const float PX[5] = float[5](205., 512., 796., 1107., 1388.);
float drop(vec2 p){ vec2 g = vec2(p.x / 26., p.y / 190.); float id = floor(g.x), r = h1(id * 1.7); g.y -= T * (.05 + r * .07) + r * 9.; float q = h2(vec2(id, floor(g.y))); vec2 f = fract(g) - vec2(.5 + (q - .5) * .55 + .05 * sin(fract(g.y) * 20.), .72 + .18 * sin(q * 9.)); return step(.55, q) * smoothstep(4.2, 1.2, length(f * vec2(26., 190.))); }
void main(){
  float asp = R.x / R.y; vec2 v = vec2(uv.x - .5, .5 - uv.y), p = cam.xy + v * vec2(asp, 1.) * cam.z; vec2 off = (cam.xy - vec2(836., 470.)); float zoom = 941. / cam.z;
  // far things follow the camera more slowly than near ones
  vec2 far = off * -.055 + M * 5.; far *= smoothstep(1.05, 1.5, zoom) * .8 + .2; far = clamp(far, -28., 28.); vec2 cp = p + vec2(-far.x, clamp(-far.y * .3, -6., 6.));
  float d0 = drop(p), dx = drop(p + vec2(1.2, 0.)) - d0, dy = drop(p + vec2(0., 1.2)) - d0; vec2 bend = vec2(dx, dy) * -26.; vec2 cq = cp + bend;
  vec3 c = crisp(t_city, cq / vec2(1672., 540.), .5 * clamp(zoom - .8, 0., 1.)); c *= 1. + d0 * .55;
  // the metro
  float run = mod(T * 105. + 1010., 3900.) - 420., ty = 361.6 + (cq.x - 956.) * .0305; vec2 tq = vec2(cq.x - run, cq.y - ty + 2.); vec4 tt = vec4(0.); if(tq.x > 0. && tq.x < 308. && tq.y > 1. && tq.y < 39.) tt = texture(t_train, tq / vec2(308., 40.)); float seen = smoothstep(738., 800., cq.x) * smoothstep(1600., 1500., cq.x); c = mix(c, tt.rgb * 1.08, tt.a * seen); c += vec3(1., .78, .45) * .22 * seen * exp(-pow(length((cq - vec2(run + 300., ty + 22.)) * vec2(1., 1.5)) / 26., 2.));
  // tail lights drift along the wet road
  { vec3 k = texture(t_city, cq / vec2(1672., 540.)).rgb; float red = smoothstep(.25, .5, k.r - k.b * .9); c += red * k * .7 * (sin(T * 2.2 + cq.x * .11 + cq.y * .2) * .5 + .2) * smoothstep(380., 400., cq.y); }
  c += flash * vec3(.26, .33, .50) * (.35 + c * 2.2) * smoothstep(520., 60., p.y); c += rain(p * vec2(1., -1.) / 420., 70., 2.2, 3.1) * vec3(.13, .17, .25) * .65;
  // the room, breathing a little
  float b = 0., near = smoothstep(560., 941., p.y); vec2 rp = p + near * vec2(off.x * .045 + M.x * 6., off.y * .03 + M.y * 3.) * smoothstep(1., 1.4, zoom); for(int i = 0; i < 5; i++){ float w = exp(-pow((p.x - PX[i]) / 78., 4.)) * smoothstep(650., 560., p.y) * smoothstep(400., 440., p.y); b += w * sin(T * (1.05 + .13 * float(i)) + float(i) * 1.9); rp.x += w * smoothstep(545., 440., p.y) * 1.1 * sin(T * .43 + float(i) * 2.4); } rp.y += b * 1.15;
  vec4 r = texture(t_room, rp / vec2(1672., 941.)); vec3 rc = mix(r.rgb, crisp(t_room, rp / vec2(1672., 941.), .75), clamp(zoom - .7, 0., 1.) * step(.99, r.a));
  // code typing itself down each laptop screen
  for(int i = 0; i < 5; i++){ vec4 s = i == 0 ? vec4(250., 534., 354., 610.) : i == 1 ? vec4(566., 534., 632., 606.) : i == 2 ? vec4(884., 534., 946., 606.) : i == 3 ? vec4(1010., 534., 1076., 604.) : vec4(1262., 530., 1352., 600.); if(rp.x > s.x && rp.x < s.z && rp.y > s.y && rp.y < s.w){ float f = float(i), ln = floor((rp.y - s.y) / 5.2), n = floor((s.w - s.y) / 5.2), cyc = fract(T * (.028 + .005 * f) + f * .23), head = min(cyc * 1.25, 1.) * n, on = step(ln + clamp((rp.x - s.x) / (s.z - s.x), 0., 1.) * .98, head); float code = smoothstep(.10, .22, max(rc.r, max(rc.g, rc.b)) - min(rc.r, min(rc.g, rc.b)) - .10) + smoothstep(.30, .42, lum(rc)); vec3 nb = textureLod(t_room, rp / vec2(1672., 941.), 3.).rgb; code = clamp(code, 0., 1.) * smoothstep(.0, .05, nb.b - nb.r); rc = mix(rc, mix(vec3(.112, .155, .235), rc * 1.3, on), code); } }
  // the old set on the right keeps the time
  { vec2 q = rp - vec2(1565., 528.); q = vec2(q.x / 31., (q.y - q.x * .075) / 26.); if(abs(q.x) < 1.2 && abs(q.y) < 1.2){ vec2 fu = vec2(q.x * .46 + .5, q.y * .60 + .5); float g = texture(t_face, fu).r, gl = textureLod(t_face, fu, 3.5).r; float sc = .92 + .08 * sin(rp.y * 2.6); rc += (vec3(1., .74, .40) * g * sc + vec3(1., .42, .10) * gl * .55) * step(abs(q.x), 1.06) * step(abs(q.y), 1.1); } }
  float lum0 = lum(rc), warm = smoothstep(.10, .40, rc.r - rc.b); rc += rc * warm * .05 * (sin(T * 1.7) * .4 + sin(T * 4.3 + rp.x * .004) * .3); rc += flash * vec3(.05, .07, .12) * (.4 + lum0);
  c = mix(c, rc, r.a);
  // light falls on whoever we are with
  float px = mix(PX[int(floor(who))], PX[min(4, int(floor(who)) + 1)], fract(who)); float pool = exp(-pow((p.x - px) / (150. + (1. - focus) * 900.), 2.) - pow((p.y - 560.) / 250., 2.) * focus); vec3 dim = mix(c * vec3(.34, .40, .56), c * 1.10, pool); c = mix(c, mix(dim, mix(c * vec3(.62, .68, .82), c, .15), (1. - r.a) * .75), focus * .92);
  for(int i = 0; i < 5; i++) c += c * lamp[i] * .7 * exp(-pow((p.x - PX[i]) / 105., 2.) - pow((p.y - 545.) / 130., 2.));
  // room for the words
  float sx = side < 0. ? 1. - uv.x : uv.x; if(side != 0.) c *= 1. - focus * .62 * smoothstep(.42, .72, sx); else c *= 1. - focus * .80 * smoothstep(.52, .30, uv.y);
  c *= 1. - (1. - focus) * (.62 * smoothstep(.36, .0, uv.y) + .42 * smoothstep(.70, 1., uv.y)); o = vec4(c * (1. - .5 * dot(v, v)), 1.);
}`;

/** On the desk clock until the first frame brings the story's time. */
const FIRST_FACE = "9:00";
/** Everything the clock can show, for the font request. */
const CLOCK_TEXT = "0123456789:";

export const room: Scene = {
  name: "room",
  fragment: ROOM,
  // `face` stays last. The engine binds these in order just before `draw`, which
  // leaves the last one's unit active, so the upload in `draw` lands on its own unit.
  textures: ["city", "room", "train", "face"],
  create({ gl, still, fontFamily, setTexture, invalidate }) {
    let disposed = false;
    const clock = createClockFace(document, fontFamily);
    const upload = (): void => setTexture("face", clock.canvas, true);
    // Drawn at once, in the stand-in font if need be, so the texture always exists.
    clock.draw(FIRST_FACE);
    upload();
    const settle = (): void => {
      if (disposed) return;
      clock.redraw();
      upload();
      invalidate();
    };
    // Only the page's own font, first in the list, for the reason given in
    // facade.ts. If it fails, the rest of the list has to do.
    const [family] = fontFamily.split(",");
    document.fonts.load(`600 92px ${family}`, CLOCK_TEXT).then(settle, settle);

    const lamps = new Float32Array(5);

    return {
      draw(uniforms, { q, layout, lamp, face }) {
        if (clock.draw(face)) upload();
        const { cam, who, focus } = roomCamera(layout, q[1], still);
        lamps.set(lamp);
        const at = (name: string) => uniforms[name] ?? null;
        gl.uniform3f(at("cam"), cam.x, cam.y, cam.z);
        gl.uniform1f(at("who"), who);
        gl.uniform1f(at("focus"), focus);
        // Where the words go: 1 right, -1 left, 0 below the person on phones.
        gl.uniform1f(at("side"), layout.tall ? 0 : who < 1.5 ? 1 : -1);
        gl.uniform1fv(at("lamp"), lamps);
      },
      dispose() {
        disposed = true;
      },
    };
  },
};
