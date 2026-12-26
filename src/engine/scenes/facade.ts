// The facade scene: the building at night (slot 0) and at sunrise (slot 5).
// The shader is copied exactly from the design. Shader text is the design: don't edit it.
import { facadeCamera } from "@/engine/layout";
import { SHADER_HEADER } from "@/engine/shaders/common";
import { SIGN_TEXT, blankSign, drawSign } from "@/engine/sign";
import type { Layout, Scene } from "@/engine/types";
import { smootherstep } from "@/lib/math";

/** `o1`: sky and skyline, the rooftop sign, the wall, and five lit rooms. */
const FACADE =
  SHADER_HEADER +
  `
uniform sampler2D t_city, t_people, t_sign; uniform vec3 cam; uniform float day, signW, on; uniform vec2 signBox, cells[5]; uniform float edges[8], lamp[5];
const vec2 CELL = vec2(.215, .2); const float TOP = -.045; const vec2 HW = vec2(.081, .067);
vec3 skyTone(float y){ vec3 a = mix(vec3(1., .74, .52), vec3(.98, .66, .60), smoothstep(-.05, .22, y)); return mix(a, vec3(.56, .60, .82), smoothstep(.12, .75, y)); }
vec3 cityAt(vec2 p, float lod){
  float w = 1.95; vec2 c = vec2((p.x + cam.x * -.0) / w + .5, 1. - (p.y + .13) / (w * .3229)); // the painted skyline, 1672 by 540
  c.x = abs(mod(c.x + .915, 1.83) - .915); float up = max(0., -c.y); vec3 n = textureLod(t_city, vec2(c.x, clamp(c.y * .72, .004, 1.)), lod).rgb;
  n = mix(n, vec3(.028, .05, .10), smoothstep(0., .25, up)); n += flash * vec3(.30, .38, .55) * smoothstep(.75, .0, c.y) * (.35 + n * 1.6);
  float L = lum(n); vec3 sky = skyTone(p.y); float cloud = fbm(vec2(p.x * 2.1 + T * .006, p.y * 6.) + 3.); sky = mix(sky, vec3(1., .86, .74), smoothstep(.45, .85, cloud) * .55); sky += vec3(1., .62, .30) * .40 * exp(-length((p - vec2(.42, .02)) * vec2(1., 1.7)) * 3.6);
  float solid = smoothstep(.36, .62, c.y * .72 + .13 * (1. - smoothstep(.02, .2, L)) - .05); vec3 d = mix(sky, mix(vec3(.50, .42, .56), sky, .36) * (.62 + L * 1.5), solid * .85); d = mix(d, sky * 1.04, smoothstep(.72, 1.02, c.y) * .5);
  return mix(n, d, day);
}
float ink(float d, float w){ return smoothstep(w, 0., abs(d)); }
vec3 inside(vec2 lp, vec3 rd, int who, float px, float a){
  float D = .26, f = float(who); vec3 hw = vec3(.1, .088, D); float tb = D / rd.z, tx = (sign(rd.x) * hw.x - lp.x) / (abs(rd.x) < 1e-4 ? 1e-4 : rd.x), ty = (sign(rd.y) * hw.y - lp.y) / (abs(rd.y) < 1e-4 ? 1e-4 : rd.y), t = min(tb, min(tx, ty)); vec3 h = vec3(lp, 0.) + rd * t;
  float sx = mod(f, 2.) < .5 ? -1. : 1.; vec3 L = vec3(sx * .045, .050, .13); float d = length(h - L); vec3 c = mix(vec3(.80, .50, .24), vec3(.66, .42, .28), h1(f + 2.)) * (.20 + .0125 / (d * d + .011)); c *= .92 + .16 * fbm(h.xy * 90. + f);
  if(t == tb){ // back wall: shelf, books, a taped-up plan
    vec2 q = h.xy - vec2(-sx * .038, .012); if(abs(q.x) < .046){ for(int i = 0; i < 2; i++){ float y = q.y - float(i) * .036 + .012; float id = floor((q.x + .05) / .0058), r = h1(id + f * 31. + float(i) * 9.); float bh = .017 + r * .010; vec3 bk = mix(vec3(.12, .20, .34), vec3(.78, .38, .14), step(.55, r)); bk = mix(bk, vec3(.82, .72, .55), step(.82, r)); float in_ = step(0., y) * step(y, bh) * step(.12, fract((q.x + .05) / .0058)) * step(.10, h1(id * 2.3 + f)); c = mix(c, bk * (.30 + .0085 / (d * d + .012)), in_); c = mix(c, vec3(.13, .07, .05), step(abs(y + .0016), .0016)); } }
    float pl = box(h.xy - vec2(sx * .052, .004), vec2(.018, .024)); c = mix(c, vec3(.92, .80, .62) * (.5 + .4 * step(.35, fract(h.y * 170.))) * .72, fill(pl, px));
  } else if(t == ty) c *= rd.y > 0. ? .62 : .35; else c *= .72;
  // hanging lamp
  vec3 lpz = vec3(lp, 0.) + rd * (.13 / rd.z); vec2 q = lpz.xy - vec2(sx * .045, .064); float shade = max(abs(q.x) - .010 - (.008 - q.y) * .62, abs(q.y) - .008); c = mix(c, vec3(.85, .34, .09), fill(shade, px)); c = mix(c, vec3(.05), fill(max(abs(q.x) - .0007, -q.y), px)); c += vec3(1., .72, .36) * (.00016 / (dot(q + vec2(0., .010), q + vec2(0., .010)) + .00007));
  // the person, seen from outside
  vec2 pp = lp + rd.xy * (.085 / rd.z) - vec2(-sx * .010, -.088); pp.y -= .0011 * sin(T * 1.3 + f * 2.); vec2 pu = vec2(pp.x / .128 + .5, 1. - pp.y / .128); if(pu.x > .02 && pu.x < .98 && pu.y > 0.02 && pu.y < 1.){ vec2 au = vec2((pu.x + f) / 5., pu.y); float m = texture(t_people, au).r, rim = m - textureLod(t_people, au + vec2(-sx * .0045, -.02), 1.).r; m = smoothstep(.35, .65, m); vec3 body = mix(vec3(.085, .058, .062), vec3(.16, .17, .26), smoothstep(.40, .95, pu.y) * .55) + vec3(.10, .20, .34) * smoothstep(.35, .0, length((pu - vec2(.5, .82)) * vec2(1., 1.3))); body += vec3(1., .55, .22) * clamp(rim, 0., 1.) * 1.1; c = mix(c, body, m); }
  // desk and the back of the laptop
  vec2 k = lp + rd.xy * (.035 / rd.z); c = mix(c, vec3(.17, .085, .045) * (1. + .9 * smoothstep(-.0615, -.0585, k.y)), step(k.y, -.0585)); float lt = box(k - vec2(-sx * .008, -.0455), vec2(.0215, .0135)) - .0015; c += vec3(.25, .45, .75) * .20 * smoothstep(.02, 0., lt); c = mix(c, vec3(.115, .125, .16) + .05 * smoothstep(-.06, -.03, k.y), fill(lt, px)); float mug = box(k - vec2(sx * .036, -.0535), vec2(.0042, .0052)); c = mix(c, vec3(.80, .47, .20), fill(mug, px));
  return c * a;
}
void main(){
  float asp = R.x / R.y; vec2 p = (uv - .5) * vec2(asp, 1.) / cam.z + cam.xy; float px = .75 / (R.y * cam.z); p += M * vec2(.004, -.003) / cam.z;
  vec3 c = cityAt(p + M * vec2(.006, 0.), .3);
  float amb = on > 8. ? 1. : smoothstep(.2, 2.4, on), power = (1. - day) * amb;
  // ---- the sign and the frame that holds it
  float k = signW / signBox.x, sb = .034; vec2 sp = vec2(p.x / k + .5, 1. - signBox.y - (p.y - sb) / (k * .25)); float capH = signW * .150;
  { vec2 q = p - vec2(0., 0.); float inx = step(abs(q.x), signW * .5 + .004), iny = step(0., q.y) * step(q.y, sb + capH * .82); float st = signW / 14.; float gx = abs(fract(q.x / st) - .5) * st; float v = fill(st * .5 - gx - .0018, px); float rl = min(abs(q.y - sb * .72), min(abs(q.y - sb - capH * .30), abs(q.y - sb - capH * .74))); float hr = fill(rl - .0015, px); vec2 e = vec2(fract(q.x / st), q.y / (sb + capH * .82)); float xb = fill((min(abs(e.x - fract(e.y * 2.)), abs(1. - e.x - fract(e.y * 2.)))) * st * .55 - .0008, px); float fr = max(max(v, hr), xb * .8) * inx * iny; vec3 fc = mix(vec3(.030, .040, .062) + vec3(.10, .08, .06) * power, vec3(.33, .27, .34), day); c = mix(c, fc, fr * .92); }
  float lit = 0., it = 0.; if(sp.x > 0. && sp.x < 1.){ for(int i = 0; i < 7; i++) if(sp.x > (i == 0 ? 0. : edges[i-1])) it = float(i); float s = on - .55 - it * .17; lit = on > 8. ? 1. : s < 0. ? 0. : s < .5 ? step(.45, fract(sin(floor(s * 22.) * 12.9 + it * 7.) * 437.)) * .75 : 1.; lit *= 1. - .05 * step(.985, h1(floor(T * 11.) + it * 3.)); lit *= 1. - day; }
  if(sp.x > 0. && sp.x < 1. && sp.y > -.1 && sp.y < 1.1){
    float a = texture(t_sign, sp).a, sh = texture(t_sign, sp - vec2(.0022, .0085)).a; c = mix(c, c * mix(.35, .62, day), sh * (1. - a) * .8); float inn = textureLod(t_sign, sp, 3.2).a;
    vec3 off = vec3(.115, .135, .185) + flash * .12, night = mix(off, vec3(.98, .90, .76) * (.84 + .16 * smoothstep(.45, 1., inn)), lit); vec3 dc = mix(vec3(.145, .135, .27), vec3(.30, .19, .29), smoothstep(-.2, .6, p.x)); dc += vec3(1., .55, .32) * .55 * (a - texture(t_sign, sp - vec2(.0016, -.0050)).a) * step(0., a); c = mix(c, mix(night, dc, day), a);
  }
  { vec2 g = clamp(sp, 0., 1.); float gl = textureLod(t_sign, g, 5.).a * .5 + textureLod(t_sign, g, 6.5).a * .7; float out_ = length((sp - g) * vec2(4., 1.)); c += vec3(1., .72, .42) * gl * .13 * exp(-out_ * 5.) * (1. - day) * (on > 8. ? 1. : smoothstep(.6, 1.9, on)); }
  // ---- the building
  if(p.y < .006){
    float wob = (ns(p * 70.) - .5) * .0016; vec2 g = vec2(p.x / CELL.x + .5, (TOP - p.y) / CELL.y); vec2 id = floor(g); vec2 l = vec2((fract(g.x) - .5) * CELL.x, (.5 - fract(g.y)) * CELL.y) + vec2(0., -.004); float r = h2(id + 3.7);
    float tone = .86 + .28 * fbm(p * vec2(16., 9.)) + .10 * (h2(floor(vec2(p.x * 9.3, p.y * 24.))) - .5), drip = fbm(vec2(p.x * 85., p.y * 3.5)); vec3 wall = vec3(.062, .080, .122) * tone; wall *= 1. - .35 * smoothstep(.52, .8, drip);
    vec3 dw = mix(vec3(.83, .60, .50), vec3(.62, .47, .50), smoothstep(.0, -.55, p.y)) * (.72 + .30 * tone) * (1. - .16 * smoothstep(.5, .8, drip)); wall = mix(wall, dw, day);
    wall += vec3(1., .74, .46) * .115 * power * exp(p.y * 7.5) * (.6 + .7 * tone) * smoothstep(signW * .5 + .22, signW * .5 - .1, abs(p.x)); wall += flash * vec3(.08, .10, .15);
    bool roof = p.y > TOP; if(roof){ wall *= 1.12; wall *= 1. - .55 * ink(p.y - TOP + .0025 + wob, .003); wall += mix(vec3(.10, .12, .17), vec3(.18, .14, .10), day) * smoothstep(-.0045, .0, p.y) ; wall = mix(wall, wall * .35, ink(p.y + .010 + wob, .0016)); }
    else {
      float slab = l.y - (CELL.y * .5 - .017); if(slab > 0.){ wall *= 1.22; wall *= 1. - .6 * ink(slab, .0026); }
      float pil = CELL.x * .5 - abs(l.x); wall *= 1. + .16 * step(pil, .013); wall *= 1. - .5 * ink(pil - .013 + wob, .0018);
      int who = -1; for(int i = 0; i < 5; i++) if(id.x == cells[i].x && id.y == cells[i].y) who = i; float bright = who >= 0 ? lamp[who] : 0.;
      for(int i = 0; i < 5; i++){ vec2 cc = vec2(cells[i].x * CELL.x, TOP - (cells[i].y + .5) * CELL.y); vec2 d = p - cc; wall += vec3(1., .56, .22) * lamp[i] * (1. - day * .75) * .115 * exp(-dot(d, d) * vec2(95.).x) * (.5 + tone * .6); }
      float d = box(l, HW), sill = box(l + vec2(0., HW.y + .010), vec2(HW.x + .012, .0045)); wall *= 1. - .55 * smoothstep(.016, 0., l.y + HW.y + .012) * step(l.y, -HW.y - .012) * step(abs(l.x), HW.x + .012);
      float frame = fill(d - .0065, px); vec3 fc = mix(vec3(.030, .038, .058), vec3(.32, .23, .25), day) + vec3(.55, .28, .09) * .35 * bright * (1. - day); wall = mix(wall, wall * .30, ink(d - .0085 + wob, .0022)); wall = mix(wall, fc, frame); wall = mix(wall, mix(vec3(.13, .16, .23), vec3(.92, .72, .60), day) * (.8 + .3 * tone) + vec3(1., .5, .18) * .28 * bright * (1. - day), fill(sill, px)); wall = mix(wall, vec3(.02), ink(sill, .0013) * .6);
      if(d < 0.){
        vec3 rd = normalize(vec3(p - cam.xy, 1.35 / pow(cam.z, .84))); vec2 rf = vec2(p.x * -.8 + id.x * .04 + rd.x * .3, .30 + l.y * 1.4 + r * .02); vec3 refl = cityAt(rf, 2.6); vec3 gl = mix(vec3(.018, .026, .046), vec3(.19, .17, .24), day) + refl * mix(.26, .74, day); gl += mix(.012, .10, day) * smoothstep(.012, .0, abs(l.x + l.y * .62 - .02 + r * .05) - .018); gl *= .82 + .3 * smoothstep(-HW.y, HW.y, l.y);
        if(who < 0){ float cur = step(.45, r) * fill(HW.y * (r * 1.7 - 1.0) - l.y, .001) ; float fold = .75 + .25 * sin(l.x * 420. + sin(l.y * 60.)); if(r > .72) cur = step(l.x, -.030) * step(.45, r); gl = mix(gl, mix(vec3(.060, .072, .104), vec3(.78, .60, .55), day) * fold, cur * .75); }
        else { vec3 in_ = inside(l, rd, who, px * 1.3, min(1.45, bright * .95 + flash * .05)); in_ += refl * .06; gl = mix(gl, in_, clamp(bright * 1.4, 0., 1.)); }
        float dr = fbm(vec2(l.x * 260. + r * 90., l.y * 26. + T * .12)); gl += (1. - day) * .05 * smoothstep(.62, .8, dr) * (bright + .3) * vec3(1., .85, .7);
        float bar = min(abs(l.x + (r > .5 ? .0 : .0)), abs(l.y - HW.y * .48) + step(l.x, 0.) * .0); vec3 bc = fc * 1.0; gl = mix(gl, bc, fill(min(abs(l.x) - .0021, abs(l.y - HW.y * .50) - .0015), px)); gl *= 1. - .45 * smoothstep(-.010, 0., d);
        wall = gl;
      } else if(who < 0 && r > .60 && r < .86){ float ac = box(l - vec2(.046, -HW.y - .0165), vec2(.030, .0145)); wall = mix(wall, mix(vec3(.105, .125, .175), vec3(.80, .66, .60), day) * (.75 + .3 * step(.4, fract(l.y * 260.)) * step(l.x, .052)), fill(ac, px)); wall = mix(wall, vec3(.015, .02, .03), ink(ac, .0016) * .8); }
      float pipe = abs(p.x - (floor(p.x / .86 + .5) * .86 + .3225)) - .0036; wall = mix(wall, mix(vec3(.040, .052, .080), vec3(.50, .36, .37), day) * (1. + .8 * smoothstep(.0, -.0036, pipe + .0018)), fill(pipe, px));
    }
    c = wall;
  }
  float zr = min(cam.z, 2.2); float rn = rain((p - cam.xy) * cam.z / zr + cam.xy, 150., 5.5, 7.5); c += rn * (vec3(.10, .13, .19) + vec3(.20, .15, .09) * power * exp(-abs(p.y - .10) * 7.)) * smoothstep(.55, .0, day) * .62;
  c *= mix(1. - .30 * dot(uv - .5, uv - .5) * 1.6, 1., day * .6); o = vec4(c, 1.);
}`;

export const facade: Scene = {
  name: "facade",
  fragment: FACADE,
  textures: ["city", "people", "sign"],
  create({ gl, still, fontFamily, setTexture, invalidate }) {
    let disposed = false;
    // Blank until the font is in, so no fallback letters flash. Uploaded at
    // once, because a missing texture would read as solid letters.
    let sign = blankSign(document);
    setTexture("sign", sign.canvas, true);
    const letter = (): void => {
      if (disposed) return;
      sign = drawSign(sign.canvas, fontFamily);
      setTexture("sign", sign.canvas, true);
      invalidate();
    };
    // Only the page's own font, first in the list: `next/font` puts a local
    // stand-in after it, and where that is missing the whole list rejects while
    // the real font may still be on its way. If the font itself fails, the rest
    // of the list has to do.
    const [family] = fontFamily.split(",");
    document.fonts.load(`800 100px ${family}`, SIGN_TEXT).then(letter, letter);

    let cellsOf: Layout["cells"] | null = null;
    const cells = new Float32Array(10);
    const lamps = new Float32Array(5);

    return {
      draw(uniforms, { slot, elapsed, s, q, layout, lamp }) {
        const sunrise = slot === 5;
        const q5 = q[5];
        const cam = facadeCamera(sunrise ? 5 : 0, { s, q5, still }, layout);
        if (cellsOf !== layout.cells) {
          cellsOf = layout.cells;
          cells.set(layout.cells.flat());
        }
        lamp.forEach((glow, i) => {
          // At sunrise the lights go out one by one.
          lamps[i] = sunrise
            ? 1 - smootherstep(q5 * 6.2 - i * 0.95)
            : 1 + glow * 0.45;
        });
        const at = (name: string) => uniforms[name] ?? null;
        gl.uniform3f(at("cam"), cam.x, cam.y, cam.z);
        gl.uniform1f(at("day"), sunrise ? smootherstep(0.58 + q5 * 0.6) : 0);
        gl.uniform2fv(at("cells"), cells);
        gl.uniform1f(at("signW"), layout.sign);
        gl.uniform2f(at("signBox"), sign.box[0], sign.box[1]);
        gl.uniform1fv(at("edges"), sign.edges);
        // Seconds since the sign was switched on; over 8 is fully lit.
        gl.uniform1f(at("on"), sunrise ? 0 : still ? 9 : elapsed);
        gl.uniform1fv(at("lamp"), lamps);
      },
      dispose() {
        disposed = true;
      },
    };
  },
};
