var w_ = new URL(`city-CTCkAmGx.webp`, import.meta.url).href,
  T_ = new URL(`room-ZxMovxFU.webp`, import.meta.url).href,
  E_ = new URL(`people-DRC38850.webp`, import.meta.url).href,
  e1 = new URL(`train-CNMP9u4w.webp`, import.meta.url).href,
  t1 = new URL(`call-DkTB-L_m.webp`, import.meta.url).href,
  n1 = new URL(`desk-Da69BNpM.webp`, import.meta.url).href,
  r1 = new URL(`pencil-BmiMkQyV.webp`, import.meta.url).href,
  i1 = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform float T; uniform vec2 R, M; uniform float flash;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i = 0; i < 4; i++){ s += a * ns(p); p = p * 2.03 + 17.3; a *= .5; } return s; }
float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
float fill(float d, float w){ return smoothstep(w, -w, d); }
float lum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }
// falling rain, in the thin slanted strokes the paintings use
float rain(vec2 p, float dens, float len, float spd){ float s = 0.; for(int i = 0; i < 3; i++){ float f = float(i); vec2 q = p * (1. + f * .55); q.x += q.y * .055; q.x *= dens; float id = floor(q.x), r = h1(id + f * 71.); float y = q.y * len + T * spd * (.75 + r * .5) + r * 17.; float c = h1(id * 3.1 + floor(y) * 7.7 + f); float fy = fract(y); s += step(.62, c) * smoothstep(.0, .75, fy) * smoothstep(1., .93, fy) * smoothstep(.5, .1, abs(fract(q.x) - .5 + (c - .8) * .8)) * (1. - f * .25); } return s; }
`,
  a1 = `
vec3 crisp(sampler2D s, vec2 u, float a){ vec2 e = 1. / vec2(textureSize(s, 0)); vec3 c = texture(s, u).rgb; vec3 b = (texture(s, u + vec2(e.x, 0)).rgb + texture(s, u - vec2(e.x, 0)).rgb + texture(s, u + vec2(0, e.y)).rgb + texture(s, u - vec2(0, e.y)).rgb) * .25; return max(c + (c - b) * a, 0.); }
`,
  o1 =
    i1 +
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
}`,
  s1 =
    i1 +
    a1 +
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
}`,
  c1 =
    i1 +
    a1 +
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
}`,
  l1 =
    i1 +
    a1 +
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
}`,
  u1 =
    i1 +
    a1 +
    `
uniform sampler2D t_desk, t_ink, t_pencil; uniform vec3 cam, tip; uniform mat3 pageL, pageR; uniform float tall;
float inkAt(vec2 p){ vec3 a = pageL * vec3(p, 1.), b = pageR * vec3(p, 1.); a.xy /= a.z; b.xy /= b.z; float s = 0.; if(a.x > 0. && a.x < 1. && a.y > 0. && a.y < 1.) s = texture(t_ink, vec2(a.x * .5, a.y)).r; if(b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) s = max(s, texture(t_ink, vec2(.5 + b.x * .5, b.y)).r); return s; }
vec4 pencil(vec2 p){ float a = -.10 * tip.z; vec2 q = p - tip.xy; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) + vec2(9., 101.); if(q.x < 0. || q.y < 0. || q.x > 436. || q.y > 110.) return vec4(0.); return texture(t_pencil, q / vec2(436., 110.)); }
void main(){
  float asp = R.x / R.y; vec2 v = vec2(uv.x - .5, .5 - uv.y), p = cam.xy + v * vec2(asp, 1.) * cam.z; p += M * vec2(5., 3.) * smoothstep(0., 594., p.y); vec2 u = p / vec2(1254., 594.); vec3 c = crisp(t_desk, u, .5); float gr = ns(p * 1.3) * .5 + ns(p * vec2(.7, 2.3)) * .5; c = mix(c, c * vec3(.17, .145, .16), clamp(inkAt(p) * (.95 + .6 * gr), 0., .95));
  float sh = pencil(p - vec2(7., 10.) * (1. + tip.z * 2.)).a; c *= 1. - .42 * sh; vec4 pn = pencil(p); c = mix(c, pn.rgb, pn.a); float fl = sin(T * 1.9) * .5 + sin(T * 5.1) * .3; c *= 1. + .035 * fl;
  { vec2 s = p - vec2(458., 6.); float up = -s.y + 30.; float w = s.x - sin(up * .03 - T * 1.1) * 14. - (fbm(vec2(up * .02 - T * .5, 3.)) - .5) * 40.; c += vec3(.85, .62, .42) * .10 * exp(-pow(w / 16., 2.)) * smoothstep(0., 30., up) * smoothstep(160., 40., up); }
  c *= mix(.40, .94, exp(-dot((p - vec2(640., 330.)) / vec2(620., 330.), (p - vec2(640., 330.)) / vec2(620., 330.)))); vec3 bg = vec3(.034, .024, .026); c = mix(bg, c, smoothstep(-10., 235., p.y) * smoothstep(-10., 250., p.x) * smoothstep(1264., 1010., p.x)); c *= 1. - .25 * smoothstep(560., 600., p.y); o = vec4(c, 1.);
}`,
  d1 =
    i1 +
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
}`,
  U = (...e) => {
    let t = [];
    for (let n = 0; n < e.length; n += 2) t.push([e[n], e[n + 1]]);
    return t;
  },
  f1 = (e, t, n, r) => U(e, t, e + n, t, e + n, t + r, e, t + r, e, t - 2),
  W = (e, t, n, r = n, i = 0, a = 6.4) =>
    Array.from({ length: 33 }, (o, s) => {
      let c = i + ((a - i) * s) / 32;
      return [e + Math.cos(c) * n, t + Math.sin(c) * r];
    }),
  p1 = (e, t, n, r, i = 12) => {
    let a = [];
    for (let o = i; o < n + r; o += i)
      a.push(U(e + Math.min(o, n), t + Math.max(0, o - n), e + Math.max(0, o - r), t + Math.min(o, r)));
    return a;
  },
  m1 = (e, t, n, r, i = 18) =>
    Array.from({ length: r }, (r, a) => U(e, t + a * i, e + n * [1, 0.8, 0.93, 0.6][a % 4], t + a * i)),
  h1 = (e, t, n = 14) => U(e, t, e + n * 0.4, t + n * 0.5, e + n * 1.2, t - n * 0.7),
  g1 = (e, t, n, r, i) => {
    let a = [e, t],
      o = [e + n * 0.87, t - n * 0.5],
      s = [e - r * 0.87, t - r * 0.5],
      c = [e + (n - r) * 0.87, t - (n + r) * 0.5],
      l = ([e, t]) => [e, t - i];
    return [
      [a, o, l(o), l(a), a],
      [a, s, l(s), l(a)],
      [l(s), l(c), l(o)],
    ];
  },
  _1 = [
    {
      L: [
        U(150, 410, 150, 190),
        U(180, 410, 180, 190),
        U(210, 410, 210, 190),
        U(146, 186, 178, 186),
        U(182, 186, 214, 186),
        U(60, 412, 440, 412),
        ...p1(70, 416, 340, 22, 26),
        W(355, 150, 30),
        W(355, 150, 30, 9, 0.4, 2.8),
        W(355, 150, 30, 9, 3.6, 5.9),
        U(330, 170, 300, 205, 268, 262, 246, 330, 236, 404),
        U(236, 404, 226, 330, 216, 262),
        U(290, 90, 250, 60),
        U(310, 78, 285, 40),
      ],
      R: [
        W(250, 240, 205, 175),
        W(250, 240, 105, 92),
        f1(232, 190, 36, 100),
        U(232, 204, 268, 204),
        U(232, 276, 268, 276),
        W(250, 120, 6),
        W(150, 180, 6),
        W(355, 170, 6),
        W(120, 290, 6),
        W(385, 285, 6),
        W(200, 365, 6),
        W(320, 360, 6),
        U(250, 205, 300, 150, 365, 110, 420, 92),
        U(404, 86, 422, 91, 412, 106),
        ...m1(60, 440, 140, 2),
        ...m1(300, 440, 140, 2),
      ],
    },
    {
      L: [
        f1(150, 60, 120, 50),
        ...[166, 182, 198, 214, 230, 246].map((e) => U(e, 66, e, 104)),
        U(160, 112, 160, 130, 128, 158, 128, 420, 292, 420, 292, 158, 260, 130, 260, 112),
        f1(128, 220, 164, 120),
        U(210, 240, 210, 300),
        U(180, 270, 240, 270),
        ...m1(150, 318, 120, 1),
        f1(330, 270, 100, 150),
        ...[0, 1, 2].flatMap((e) => [0, 1].map((t) => W(356 + t * 46, 298 + e * 46, 15, 12))),
      ],
      R: [
        U(40, 130, 210, 100, 460, 140),
        U(60, 330, 250, 300, 450, 350),
        U(140, 40, 170, 250, 130, 450),
        U(340, 50, 320, 240, 360, 460),
        f1(60, 360, 56, 44),
        f1(210, 150, 74, 60),
        f1(380, 180, 60, 70),
        f1(200, 350, 80, 60),
        U(88, 340, 150, 318),
        U(166, 312, 200, 306),
        U(216, 302, 250, 300),
        U(268, 300, 326, 312),
        U(330, 296, 326, 262),
        U(322, 244, 326, 214),
        U(330, 196, 334, 150),
        W(336, 84, 26, 26, 2.4, 7),
        U(317, 101, 336, 136, 354, 102),
        W(336, 82, 9),
        U(54, 362, 88, 334, 122, 362),
        W(88, 382, 4),
      ],
    },
    {
      L: [
        U(110, 90, 330, 60, 372, 380, 150, 410, 110, 88),
        U(130, 86, 126, 70, 346, 42, 388, 360, 372, 364),
        U(146, 68, 143, 54, 362, 26, 402, 340, 389, 344),
        f1(140, 112, 58, 66),
        W(169, 136, 12),
        W(169, 176, 22, 18, 3.3, 6.1),
        ...m1(216, 116, 110, 3, 20),
        ...m1(150, 214, 180, 4, 24),
        ...m1(162, 322, 170, 3, 22),
        U(410, 230, 480, 230),
        U(464, 216, 482, 230, 464, 246),
      ],
      R: [
        f1(70, 60, 350, 380),
        W(136, 128, 34),
        W(136, 118, 11),
        W(136, 156, 21, 17, 3.3, 6.1),
        ...m1(194, 108, 180, 2, 26),
        ...[210, 262, 314, 366].flatMap((e, t) => [
          f1(100, e, 24, 24),
          h1(105, e + 12, 17),
          U(146, e + 12, 146 + [210, 170, 230, 140][t], e + 12),
        ]),
        U(70, 184, 420, 184),
      ],
    },
    {
      L: [
        U(50, 400, 50, 230, 130, 170, 130, 230, 210, 170, 210, 230, 290, 170, 290, 400, 48, 400),
        U(290, 270, 440, 270, 440, 400, 290, 400),
        U(330, 268, 338, 80, 374, 80, 382, 268),
        U(336, 110, 376, 110),
        W(376, 56, 16, 12),
        W(402, 38, 22, 15),
        W(436, 22, 26, 15),
        f1(76, 270, 40, 36),
        f1(150, 270, 40, 36),
        f1(222, 270, 40, 36),
        f1(140, 340, 60, 60),
        f1(320, 300, 90, 40),
        ...p1(320, 300, 90, 40, 13),
        U(30, 402, 470, 402),
      ],
      R: [
        ...g1(250, 420, 190, 190, 70),
        ...g1(300, 330, 80, 80, 90),
        ...g1(190, 340, 70, 60, 44),
        ...[0.25, 0.5, 0.75].flatMap((e) => [
          U(250 + 165 * e, 420 - 95 * e, 85 + 165 * e, 325 - 95 * e),
          U(250 - 165 * e, 420 - 95 * e, 415 - 165 * e, 325 - 95 * e),
        ]),
        U(300, 150, 300, 90, 360, 70),
        W(372, 66, 11),
        U(160, 250, 130, 180, 90, 170),
        W(78, 168, 11),
        ...m1(396, 60, 70, 2, 16),
        ...m1(40, 200, 70, 2, 16),
      ],
    },
    {
      L: [
        f1(50, 90, 400, 320),
        ...[154, 218, 282, 346].map((e) => U(50, e, 450, e)),
        ...[
          [130, 90],
          [250, 90],
          [370, 90],
          [90, 154],
          [190, 154],
          [310, 154],
          [410, 154],
          [130, 218],
          [370, 218],
          [90, 282],
          [410, 282],
          [130, 346],
          [250, 346],
          [370, 346],
        ].map(([e, t]) => U(e, t, e, t + 64)),
        U(
          196,
          236,
          230,
          208,
          268,
          220,
          306,
          206,
          322,
          250,
          300,
          292,
          312,
          322,
          262,
          334,
          222,
          318,
          190,
          326,
          182,
          280,
          196,
          234,
        ),
        ...p1(200, 226, 104, 92, 10),
      ],
      R: [
        W(110, 120, 28),
        W(270, 80, 28),
        W(400, 170, 28),
        W(150, 290, 28),
        W(300, 250, 28),
        W(390, 370, 28),
        U(136, 110, 243, 86),
        U(292, 98, 378, 152),
        U(120, 146, 142, 263),
        U(178, 284, 272, 256),
        U(282, 107, 296, 222),
        U(320, 270, 372, 348),
        W(300, 250, 62),
        W(300, 250, 68),
        U(258, 304, 204, 372),
        U(248, 296, 194, 364, 204, 374),
        U(286, 236, 314, 264),
        U(314, 236, 286, 264),
        ...m1(60, 420, 150, 2),
      ],
    },
  ],
  v1 = ([e, t, n, r]) => {
    let i = t[0] - n[0],
      a = r[0] - n[0],
      o = e[0] - t[0] + n[0] - r[0],
      s = t[1] - n[1],
      c = r[1] - n[1],
      l = e[1] - t[1] + n[1] - r[1],
      u = i * c - a * s,
      d = (o * c - a * l) / u,
      f = (i * l - o * s) / u;
    return [
      t[0] - e[0] + d * t[0],
      r[0] - e[0] + f * r[0],
      e[0],
      t[1] - e[1] + d * t[1],
      r[1] - e[1] + f * r[1],
      e[1],
      d,
      f,
      1,
    ];
  },
  y1 = ([e, t, n, r, i, a, o, s, c]) => [
    i * c - a * s,
    n * s - t * c,
    t * a - n * i,
    a * o - r * c,
    e * c - n * o,
    n * r - e * a,
    r * s - i * o,
    t * o - e * s,
    e * i - t * r,
  ],
  b1 = (e) => e.map(([e, t]) => [e + 60, t + 180]),
  x1 = [
    v1(
      b1([
        [112, 112],
        [408, 72],
        [606, 318],
        [246, 372],
      ]),
    ),
    v1(
      b1([
        [474, 88],
        [806, 42],
        [1004, 184],
        [634, 272],
      ]),
    ),
  ],
  S1 = x1.map((e) => {
    let t = y1(e);
    return new Float32Array([t[0], t[3], t[6], t[1], t[4], t[7], t[2], t[5], t[8]]);
  }),
  C1 = (e, t, n) => {
    let r = x1[e],
      i = t / 500,
      a = n / 480,
      o = r[6] * i + r[7] * a + 1;
    return [(r[0] * i + r[1] * a + r[2]) / o, (r[3] * i + r[4] * a + r[5]) / o];
  },
  w1 = [731, 492],
  T1 = (e, t = 0, n = 1) => Math.min(n, Math.max(t, e)),
  E1 = (e, t, n) => e + (t - e) * n,
  e0 = (e) => (e = T1(e)) * e * e * (e * (e * 6 - 15) + 10),
  t0 = {
    wide: [
      [-3, 0],
      [-1, 0],
      [0, 1],
      [2, 0],
      [3, 1],
    ],
    tall: [
      [-1, 0],
      [1, 0],
      [0, 1],
      [-1, 2],
      [1, 2],
    ],
  },
  n0 = [0.215, 0.2],
  r0 = [205, 512, 796, 1107, 1388];
function i0(e, t) {
  let n = e / t,
    r = n < 0.85,
    i = r ? 0.7 : Math.min(1.36, n * 0.86),
    a = t0[r ? `tall` : `wide`],
    o = r ? 0.62 * Math.min(1, n / 0.49) : 1;
  return {
    a: n,
    tall: r,
    sign: i,
    cells: a,
    night: { x: 0, y: r ? -0.27 : -0.075 - T1((n - 1.67) * 0.17, 0, 0.085), z: o },
    dawn: { x: 0, y: r ? 0 : 0.17, z: o },
    into: { x: a[2][0] * n0[0], y: -0.045 - (a[2][1] + 0.5) * n0[1] - 0.004, z: 9 },
  };
}
function a0(e, { still: t, onFrame: n }) {
  let r = e.getContext(`webgl2`, { antialias: !1, alpha: !1, powerPreference: `high-performance` });
  if (!r) throw Error(`no webgl`);
  let i = r.getExtension(`KHR_parallel_shader_compile`),
    a = (e, t) => {
      let n = r.createShader(e);
      return (r.shaderSource(n, t), r.compileShader(n), n);
    },
    o = (e) => {
      let t = r.createProgram(),
        n = a(r.FRAGMENT_SHADER, e);
      return (
        r.attachShader(
          t,
          a(
            r.VERTEX_SHADER,
            `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`,
          ),
        ),
        r.attachShader(t, n),
        r.bindAttribLocation(t, 0, `a`),
        r.linkProgram(t),
        { p: t, f: n, u: null }
      );
    },
    s = (e) => {
      if (e.u) return !0;
      let { p: t, f: n } = e;
      if (i && !r.getProgramParameter(t, i.COMPLETION_STATUS_KHR)) return !1;
      if (!r.getProgramParameter(t, r.LINK_STATUS))
        throw Error(r.getProgramInfoLog(t) + r.getShaderInfoLog(n));
      let a = {};
      for (let e = 0; e < r.getProgramParameter(t, r.ACTIVE_UNIFORMS); e++) {
        let n = r.getActiveUniform(t, e).name.replace(`[0]`, ``);
        a[n] = r.getUniformLocation(t, n);
      }
      return ((e.u = a), !0);
    },
    c = { glass: d1, facade: o1, room: s1, street: c1, call: l1, desk: u1 },
    l = {},
    u = (e) => s((l[e] ||= o(c[e]))),
    d = [`facade`, `room`, `street`, `call`, `desk`, `facade`];
  (r.bindBuffer(r.ARRAY_BUFFER, r.createBuffer()),
    r.bufferData(r.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), r.STATIC_DRAW),
    r.enableVertexAttribArray(0),
    r.vertexAttribPointer(0, 2, r.FLOAT, !1, 0, 0),
    r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1));
  let f = {},
    p = (e, t, n) => {
      let i = f[e] || (f[e] = r.createTexture());
      (r.bindTexture(r.TEXTURE_2D, i),
        t
          ? r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, r.RGBA, r.UNSIGNED_BYTE, t)
          : r.texImage2D(
              r.TEXTURE_2D,
              0,
              r.RGBA,
              1,
              1,
              0,
              r.RGBA,
              r.UNSIGNED_BYTE,
              new Uint8Array([8, 14, 26, 0]),
            ),
        n && r.generateMipmap(r.TEXTURE_2D),
        r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MIN_FILTER, n ? r.LINEAR_MIPMAP_LINEAR : r.LINEAR),
        r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MAG_FILTER, r.LINEAR),
        r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_S, r.CLAMP_TO_EDGE),
        r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_T, r.CLAMP_TO_EDGE));
    },
    m = !1,
    h = !0,
    g = !1,
    _ = (e, t) => {
      p(e);
      let n = new Image();
      return (
        (n.src = t),
        n
          .decode()
          .then(() => createImageBitmap(n, { premultiplyAlpha: `none`, colorSpaceConversion: `none` }))
          .then((t) => {
            m || (p(e, t, !0), (h = !0));
          })
          .catch(() => {})
      );
    },
    v = Promise.all([_(`city`, w_), _(`people`, E_)]);
  (v.then(() => {
    g = !0;
  }),
    v
      .then(() => Promise.all([_(`room`, T_), _(`train`, e1)]))
      .then(() => {
        (_(`call`, t1), _(`desk`, n1), _(`pencil`, r1));
      }));
  let y = document.createElement(`canvas`);
  ((y.width = 2048), (y.height = 512));
  let b = new Float32Array(8),
    x = [1, 0.3],
    S = () => {
      let e = y.getContext(`2d`),
        t = `SaiTama`;
      (e.clearRect(0, 0, 2048, 512),
        (e.fillStyle = `#fff`),
        (e.textBaseline = `alphabetic`),
        (e.font = `800 400px Archivo, Arial, sans-serif`));
      try {
        ((e.fontStretch = `expanded`), (e.letterSpacing = `4px`));
      } catch {}
      let n = e.measureText(t);
      e.font = `800 ${Math.min(500, 784e3 / n.width)}px Archivo, Arial, sans-serif`;
      try {
        e.fontStretch = `expanded`;
      } catch {}
      n = e.measureText(t);
      let r = (2048 - n.width) / 2;
      (e.fillText(t, r, 440),
        (b = new Float32Array(
          [...t].map((n, i) => (r + e.measureText(t.slice(0, i + 1)).width) / 2048).concat(1),
        )),
        (x = [n.width / 2048, 72 / 512]),
        p(`sign`, y, !0),
        (h = !0));
    };
  (S(), document.fonts.load(`800 100px Archivo`, `SaiTama`).then(() => !m && S()));
  let C = document.createElement(`canvas`);
  ((C.width = 256), (C.height = 128));
  let w = ``,
    T = (e) => {
      if (e === w) return;
      w = e;
      let t = C.getContext(`2d`);
      ((t.fillStyle = `#000`),
        t.fillRect(0, 0, 256, 128),
        (t.fillStyle = `#fff`),
        (t.font = `600 92px Archivo, Arial`),
        (t.textAlign = `center`),
        (t.textBaseline = `middle`),
        t.fillText(e, 128, 68, 240),
        p(`face`, C, !0));
    };
  T(`9:00`);
  let E = (function (e) {
    let t = document.createElement(`canvas`);
    ((t.width = 1536), (t.height = 768));
    let n = t.getContext(`2d`),
      r = null,
      i = 0,
      a = 0,
      o = !0,
      s = [...w1, 0],
      c = (e) => {
        let t = e * 97 + 5,
          n = () => (t = (t * 16807) % 0x7fffffff) / 0x7fffffff - 0.5,
          r = [];
        [
          [`L`, 0],
          [`R`, 1],
        ].forEach(([t, i]) =>
          _1[e][t].forEach((e) => {
            let t = [];
            for (let r = 0; r < e.length - 1; r++) {
              let [i, a] = e[r],
                [o, s] = e[r + 1],
                c = Math.max(1, Math.ceil(Math.hypot(o - i, s - a) / 14));
              for (let e = +!!r; e <= c; e++)
                t.push([i + ((o - i) * e) / c + n() * 1.7, a + ((s - a) * e) / c + n() * 1.7]);
            }
            r.push({ page: i, pts: t, w: 3.7 + n() * 1.2 });
          }),
        );
        let i = 0;
        for (let e of r)
          ((e.at = i),
            (e.len = e.pts.reduce(
              (t, n, r) => (r ? t + Math.hypot(n[0] - e.pts[r - 1][0], n[1] - e.pts[r - 1][1]) : 0),
              0,
            )),
            (i += e.len + 26));
        return { list: r, total: i };
      },
      l = (e) => {
        for (let t of r.list) {
          if (t.at > e) break;
          if (t.at + t.len < a) continue;
          let r = t.at;
          for (let i = 1; i < t.pts.length; i++) {
            let o = t.pts[i - 1],
              c = t.pts[i],
              l = Math.hypot(c[0] - o[0], c[1] - o[1]);
            if (r + l > a && r < e) {
              ((n.strokeStyle = `rgb(255 255 255 / .82)`),
                (n.lineCap = `round`),
                (n.lineWidth = t.w * (0.85 + 0.3 * Math.abs(Math.sin(i * 1.7 + t.at)))));
              let u = t.page * 768,
                d = Math.max(0, (a - r) / l),
                f = Math.min(1, (e - r) / l);
              (n.beginPath(),
                n.moveTo(u + (o[0] + (c[0] - o[0]) * d) * 1.536, (o[1] + (c[1] - o[1]) * d) * 1.6),
                n.lineTo(u + (o[0] + (c[0] - o[0]) * f) * 1.536, (o[1] + (c[1] - o[1]) * f) * 1.6),
                n.stroke(),
                (s = [...C1(t.page, o[0] + (c[0] - o[0]) * f, o[1] + (c[1] - o[1]) * f), 1]));
            }
            r += l;
          }
        }
        a = e;
      },
      u = () => {
        ((n.fillStyle = `#000`), n.fillRect(0, 0, 1536, 768));
      };
    return (
      u(),
      {
        canvas: t,
        start(t, n) {
          ((r = c(t)), (i = n + 0.25), (a = 0), (o = !1), u(), e && (l(r.total), (o = !0), (s = [...w1, 0])));
        },
        step(t) {
          if (!r || o) return e;
          let n = Math.min(1, Math.max(0, (t - i) / 4.6));
          return (l(r.total * n), n >= 1 && (o = !0), !0);
        },
        tip: (() => {
          let t = [...w1, 0],
            n = 0;
          return (r) => {
            let i = o ? [...w1, 0] : s,
              a = Math.min(0.1, Math.max(0, r - n));
            n = r;
            let c = e ? 1 : 1 - Math.exp(-a * (o ? 5 : 26));
            for (let e = 0; e < 3; e++) t[e] += (i[e] - t[e]) * c;
            return t;
          };
        })(),
      }
    );
  })(t);
  p(`ink`, E.canvas);
  let D = document.createElement(`canvas`);
  ((D.width = 256), (D.height = 160));
  let O = D.getContext(`2d`, { willReadFrequently: !0 });
  ((O.fillStyle = `#000`), O.fillRect(0, 0, 256, 160), p(`wipe`, D));
  let ee = 0,
    te = null,
    ne = (e, t) => {
      let n = e * 256,
        r = t * 160;
      ((O.strokeStyle = `rgba(255,255,255,.5)`), (O.lineCap = `round`));
      for (let e of [34, 24, 15])
        ((O.lineWidth = e),
          O.beginPath(),
          O.moveTo(te?.[0] ?? n, te?.[1] ?? r),
          O.lineTo(n + 0.01, r),
          O.stroke());
      ((te = [n, r]), (ee = 6));
    },
    re = 1,
    ie = 1,
    ae = 1,
    k = i0(1, 1),
    oe = [0, 1].map(() => ({ t: r.createTexture(), f: r.createFramebuffer() })),
    se = () => {
      let t = innerWidth,
        n = innerHeight;
      k = i0(t, n);
      let i = Math.min(devicePixelRatio || 1, 1.75) * ae;
      ((re = Math.max(2, Math.round(t * i))),
        (ie = Math.max(2, Math.round(n * i))),
        (e.width = re),
        (e.height = ie));
      for (let e of oe)
        (r.bindTexture(r.TEXTURE_2D, e.t),
          r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, re, ie, 0, r.RGBA, r.UNSIGNED_BYTE, null),
          r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MIN_FILTER, r.LINEAR_MIPMAP_LINEAR),
          r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MAG_FILTER, r.LINEAR),
          r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_S, r.CLAMP_TO_EDGE),
          r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_T, r.CLAMP_TO_EDGE),
          r.bindFramebuffer(r.FRAMEBUFFER, e.f),
          r.framebufferTexture2D(r.FRAMEBUFFER, r.COLOR_ATTACHMENT0, r.TEXTURE_2D, e.t, 0));
      h = !0;
    },
    ce = { s: 0, q: [0, 0, 0, 0, 0, 0] },
    A = { s: 0, q: [0, 0, 0, 0, 0, 0] },
    j = [0, 0],
    le = [0, 0],
    ue = -1,
    de = [0, 0, 0, 0, 0],
    fe = 0,
    pe = 0,
    me = 0,
    he = 0,
    ge = 0,
    M = 0,
    N = 9,
    _e = () => {
      let e = k.a,
        t = A.q[1] * 5.999,
        n = Math.min(5, Math.floor(t)),
        r = e0((t - n - 0.52) / 0.48),
        i = (n) => {
          if (n === 0) {
            let n = Math.min(941, 1672 / e) * (k.tall ? 0.97 : 0.985),
              r = n * e;
            return [
              k.tall ? E1(r / 2 + 20, 1640 - r / 2, e0(t * 1.6)) : 836,
              k.tall ? 470 : T1(505, n / 2, 941 - n / 2),
              n,
            ];
          }
          let r = k.tall ? Math.min(690, 330 / e) : Math.min(505, 1672 / e),
            i = r * e,
            a = k.tall ? 0.5 : n < 3 ? 0.27 : 0.71;
          return [T1(r0[n - 1] - (a - 0.5) * i, i / 2, 1672 - i / 2), k.tall ? 480 + r * 0.2 : 545, r];
        },
        a = i(n),
        o = i(Math.min(5, n + 1)),
        s = Math.sin(r * Math.PI) * (n > 0 ? 34 : 0);
      return {
        cam: [E1(a[0], o[0], r), E1(a[1], o[1], r), E1(a[2], o[2], r) + s],
        who: n === 0 ? 0 : E1(n - 1, Math.min(4, n), r),
        focus: n === 0 ? r : 1,
      };
    },
    P = (e, t, n, r) => {
      let i = k.tall ? r : n;
      return [i[0] * e, i[1] * t, i[2] * t];
    },
    ve = (e, t) =>
      t.forEach((t, n) => {
        (r.activeTexture(r.TEXTURE0 + n), r.bindTexture(r.TEXTURE_2D, f[t]), r.uniform1i(e.u[`t_` + t], n));
      }),
    ye = (e) => (
      r.useProgram(e.p),
      r.uniform1f(e.u.T, fe),
      r.uniform2f(e.u.R, re, ie),
      e.u.M && r.uniform2f(e.u.M, le[0], le[1]),
      e.u.flash && r.uniform1f(e.u.flash, M),
      e.u
    ),
    be = (e) => {
      (r.bindFramebuffer(r.FRAMEBUFFER, e), r.viewport(0, 0, re, ie), r.drawArrays(r.TRIANGLES, 0, 3));
    },
    F = k.night,
    xe = (e, n) => {
      let i;
      if (e === 0 || e === 5) {
        let n = e === 5,
          a = n ? 0 : e0(T1(A.s) * 1.12);
        ((i = ye(l.facade)), ve(l.facade, [`city`, `people`, `sign`]));
        let o = n ? k.dawn : k.night,
          s = o.z * (k.into.z / o.z) ** +a,
          c = (1 / s - 1 / o.z) / (1 / k.into.z - 1 / o.z),
          u = {
            x: E1(o.x, k.into.x, c),
            y: E1(o.y, k.into.y, c) + (n ? (t ? 0 : (1 - e0(A.q[5])) * 0.05) : 0),
            z: s,
          };
        (n || (F = u),
          r.uniform3f(i.cam, u.x, u.y, u.z),
          r.uniform1f(i.day, n ? e0(0.58 + A.q[5] * 0.6) : 0),
          r.uniform2fv(i.cells, k.cells.flat()),
          r.uniform1f(i.signW, k.sign),
          r.uniform2f(i.signBox, ...x),
          r.uniform1fv(i.edges, b),
          r.uniform1f(i.on, n ? 0 : t ? 9 : ge),
          r.uniform1fv(
            i.lamp,
            de.map((e, t) => (n ? 1 - e0(A.q[5] * 6.2 - t * 0.95) : 1 + e * 0.45)),
          ));
      } else if (e === 1) {
        let e = _e();
        ((i = ye(l.room)),
          ve(l.room, [`city`, `room`, `train`, `face`]),
          r.uniform3f(i.cam, ...e.cam),
          r.uniform1f(i.who, e.who),
          r.uniform1f(i.focus, e.focus),
          r.uniform1f(i.side, k.tall ? 0 : e.who < 1.5 ? 1 : -1),
          r.uniform1fv(i.lamp, de));
      } else if (e === 2)
        ((i = ye(l.street)),
          ve(l.street, [`call`]),
          r.uniform1f(i.fix, t ? 1 : A.q[2]),
          r.uniform1f(i.tall, +!!k.tall));
      else if (e === 3) {
        ((i = ye(l.call)), ve(l.call, [`call`]));
        let e = Math.min(1.62, 0.97 / k.a),
          n = (e * k.a) / 2;
        (r.uniform3f(
          i.cam,
          ...P(
            1254,
            1254,
            [k.a > 1.2 ? 0.985 - 0.43 * k.a : 0.55, 0.47, 0.86],
            [T1(0.54, n + 0.01, 0.99 - n), e / 2 - (e / 1.62) * 0.07, e],
          ),
        ),
          r.uniform1f(i.q, t ? 1 : A.q[3]),
          r.uniform1f(i.tall, +!!k.tall));
      } else {
        ((i = ye(l.desk)),
          E.step(fe) && p(`ink`, E.canvas),
          ve(l.desk, [`desk`, `ink`, `pencil`]),
          r.uniform3f(
            i.cam,
            ...((e) => [k.tall ? 650 : 627, 590 - e / 2, e])(k.tall ? 860 / k.a : Math.max(1240 / k.a, 800)),
          ),
          r.uniform1f(i.tall, +!!k.tall),
          r.uniformMatrix3fv(i.pageL, !1, S1[0]),
          r.uniformMatrix3fv(i.pageR, !1, S1[1]));
        let e = E.tip(fe);
        r.uniform3f(i.tip, ...e);
      }
      be(n);
    },
    Se = (i) => {
      if (((me = requestAnimationFrame(Se)), document.hidden)) return;
      let a = Math.min(1, (i - pe) / 1e3 || 0.016),
        o = Math.min(0.05, a);
      ((pe = i), (he ||= i));
      let s = T1(Math.round(A.s), 0, 5),
        m = u(`glass`),
        _ = u(d[s]);
      if (!m || !_ || !g) return;
      for (let e of Object.keys(c))
        if (!u(e)) {
          h = !0;
          break;
        }
      e.dataset.on || (e.dataset.on = 1);
      let v = t ? 1 : 1 - Math.exp(-o * 6.5),
        y = 0;
      ((A.s += (ce.s - A.s) * v), (y += Math.abs(ce.s - A.s)));
      for (let e = 0; e < 6; e++) ((A.q[e] += (ce.q[e] - A.q[e]) * v), (y += Math.abs(ce.q[e] - A.q[e])));
      if (t && !h && y < 1e-4) return;
      if (((h = !1), t)) fe = 40;
      else {
        ((fe += o), (ge += a));
        for (let e = 0; e < 2; e++) le[e] += (j[e] - le[e]) * (1 - Math.exp(-o * 3));
        (fe > N && ((M = 1), (N = fe + 13 + Math.random() * 9)), (M *= Math.exp(-o * 2.6)));
      }
      (de.forEach((e, t) => (de[t] += (+(t === ue) - e) * (1 - Math.exp(-o * 9)))),
        ee > 0 &&
          ((ee -= o), (O.fillStyle = `rgba(0,0,0,${o * 0.5})`), O.fillRect(0, 0, 256, 160), p(`wipe`, D)));
      let b = T1(A.s, 0, 5),
        x = Math.min(4, Math.floor(b));
      (l[d[x]]?.u && l[d[x + 1]]?.u) || ((b = s), (x = Math.min(4, s)), (h = !0));
      let S = b - x,
        C = S > 0.004 && S < 0.996,
        w = S >= 0.996 ? x + 1 : x;
      (n({ s: b, cam: F, V: k, room: _e(), soft: le, setFace: T }),
        xe(w, oe[0].f),
        r.activeTexture(r.TEXTURE0),
        r.bindTexture(r.TEXTURE_2D, oe[0].t),
        r.generateMipmap(r.TEXTURE_2D),
        C &&
          (xe(x + 1, oe[1].f),
          r.activeTexture(r.TEXTURE0),
          r.bindTexture(r.TEXTURE_2D, oe[1].t),
          r.generateMipmap(r.TEXTURE_2D)));
      let E = ye(l.glass);
      (r.activeTexture(r.TEXTURE0),
        r.bindTexture(r.TEXTURE_2D, oe[0].t),
        r.uniform1i(E.A, 0),
        r.activeTexture(r.TEXTURE1),
        r.bindTexture(r.TEXTURE_2D, oe[+!!C].t),
        r.uniform1i(E.B, 1),
        r.activeTexture(r.TEXTURE2),
        r.bindTexture(r.TEXTURE_2D, f.wipe),
        r.uniform1i(E.t_wipe, 2),
        r.uniform1f(E.k, C ? S : 0),
        r.uniform1f(E.enter, C && x === 0 ? 1 : 0));
      let te = [0, 0, 0.36, 0, 0, 0],
        ne = [0.22, 0, 1, 0, 0, 0],
        re = Math.min(5, w + 1);
      (r.uniform2f(E.fog, te[w], te[re]),
        r.uniform2f(E.wet, ne[w], ne[re]),
        r.uniform1f(E.dawn, b > 4 ? b - 4 : 0),
        be(null),
        !t &&
          i - he > 2500 &&
          ((Ce += o > 0.024 ? 1 : -0.6),
          (Ce = Math.max(0, Ce)) > 45 && ae > 0.55 && ((ae *= 0.82), (Ce = 0), se())));
    },
    Ce = 0,
    we = (e) => {
      ((j[0] = (e.clientX / innerWidth) * 2 - 1),
        (j[1] = (e.clientY / innerHeight) * 2 - 1),
        Math.abs(A.s - 2) < 0.45
          ? (ne(e.clientX / innerWidth, e.clientY / innerHeight), (h = !0))
          : (te = null));
    };
  return (
    se(),
    addEventListener(`resize`, se),
    addEventListener(`pointermove`, we, { passive: !0 }),
    e.addEventListener(`webglcontextlost`, (e) => e.preventDefault()),
    (me = requestAnimationFrame(Se)),
    {
      first: v,
      go(e, n) {
        ((ce.s = t ? Math.round(e) : e), (ce.q = n), (h = !0));
      },
      snap(e, n) {
        (t && (e = Math.round(e)), (ce.s = A.s = e), (ce.q = n), (A.q = [...n]), (h = !0));
      },
      hover(e) {
        ue = e;
      },
      sketch(e) {
        (E.start(e, fe), (h = !0));
      },
      stop() {
        ((m = !0),
          cancelAnimationFrame(me),
          removeEventListener(`resize`, se),
          removeEventListener(`pointermove`, we),
          Object.values(f).forEach((e) => r.deleteTexture(e)),
          oe.forEach((e) => {
            (r.deleteTexture(e.t), r.deleteFramebuffer(e.f));
          }),
          Object.values(l).forEach((e) => r.deleteProgram(e.p)));
      },
    }
  );
}
var o0 = (e) => `https://www.linkedin.com/in/${e}/`,
  s0 = [
    {
      name: `Keshav Jha`,
      role: `Team leader`,
      now: `Forward Deployed Engineer, MyOperator`,
      url: o0(`therealsaitama`),
      line: `Has won 13 hackathons and is on the way to 20.`,
      solved: `At EDXSO, turned piles of messy PDFs and spreadsheets into clean records people could search.`,
    },
    {
      name: `Aarjav Jain`,
      role: ``,
      now: `Applied AI Engineer, Founder's Office, MyOperator`,
      url: o0(`aarjav-jain0715`),
      line: `Stopped asking “does it work?” and started asking “what happens when it fails?”`,
      solved: `Went from intern to full-time in six months by fixing whatever landed on the desk: hiring, HR, support.`,
    },
    {
      name: `Yashash Gupta`,
      role: ``,
      now: `Forward Deployed Engineer, MyOperator`,
      url: o0(`yashash-gupta-4195bb1b4`),
      line: `Co-founded a company in 2020 and ran its technology for over four years.`,
      solved: `Then became CTO at Acutus AI, building simulations for healthcare, logistics and manufacturing.`,
    },
    {
      name: `Mohammad Kaif Ahmed`,
      role: ``,
      now: `Founder and AI Engineer, BraiinIt`,
      url: o0(`mohammad-kaif-ahmed`),
      line: `Has shipped six mobile apps with more than 7 million downloads.`,
      solved: `Owns products from the first client call to release, and grades how AI coding agents behave at Patronus AI.`,
    },
    {
      name: `Neeraj Jain`,
      role: ``,
      now: `Forward Deployed Engineer, MyOperator`,
      url: o0(`neeraj-jain-054937119`),
      line: `Sits with the client until the real problem shows up.`,
      solved: `Three years of enterprise systems at TCS, then the backend of a medicine delivery app at Repill.`,
    },
  ],
  c0 = [
    {
      title: `Follow the match live`,
      text: `CricScore, a cricket app with over 5 million downloads.`,
      by: `Mohammad Kaif`,
    },
    {
      title: `Get medicine to the door`,
      text: `Ordering, live tracking and nearby pharmacy stock at Repill.`,
      by: `Neeraj`,
    },
    {
      title: `Hire without the paperwork`,
      text: `Hiring and onboarding that read the documents themselves, at MyOperator.`,
      by: `Aarjav`,
    },
    {
      title: `Test a factory before it exists`,
      text: `Digital twins and synthetic data at Acutus AI.`,
      by: `Yashash`,
    },
    {
      title: `Find the hole before they do`,
      text: `GateWright, a security audit tool that asks for proof.`,
      by: `Keshav`,
    },
  ],
  l0 = [
    {
      id: `bolo`,
      problem: `The streetlight is out. Nobody wants to fill in a form.`,
      name: `Bolo Shikayat`,
      what: `Say what is wrong in Hindi and it becomes a proper civic complaint.`,
      result: `Shortlisted for the grand finale`,
      event: `India Runs on Voice, by Scaler and Wispr Flow. We cleared every round, but could not travel to the final in Bengaluru.`,
      demo: ``,
      code: ``,
    },
    {
      id: `oncall`,
      problem: `It is 3 am, the servers are down and you are half asleep.`,
      name: `OnCall Voice SRE`,
      what: `Talks an engineer through a Kubernetes failure in Hinglish, step by step.`,
      result: `13th of more than 180 teams`,
      event: `Infer-a-Thon, by Superlinked and Geek Room. The top 12 went to the final.`,
      demo: ``,
      code: ``,
    },
  ],
  u0 = [0.16, 1, 0.3, 1],
  d0 = [`Friday`, `Saturday`, `Sunday`],
  f0 = [21, 22.5, 44, 51, 52.5, 54],
  p0 = (e) => e.name.split(` `)[+!!e.name.startsWith(`Mohammad`)],
  m0 = (e) => {
    let t = Math.floor(e * 4 + 0.01) / 4,
      n = Math.floor(t % 24),
      r = Math.round((t % 1) * 60),
      i = `${n % 12 || 12}:${String(r).padStart(2, `0`)}`;
    return [`${d0[Math.min(2, Math.floor(t / 24))]} ${i} ${n < 12 ? `am` : `pm`}`, i];
  },
  h0 = [125, 442, 820, 1172, 1480],
  g0 = ({ lines: e, as: t = `h2`, delay: n = 0 }) => {
    let r = S_[t];
    return H.jsx(r, {
      initial: `a`,
      whileInView: `b`,
      viewport: { amount: 0.2 },
      children: e.map((e, t) =>
        H.jsxs(
          `span`,
          {
            className: `mask`,
            children: [
              H.jsx(S_.span, {
                variants: {
                  a: { y: `108%` },
                  b: { y: 0, transition: { duration: 1, delay: n + t * 0.09, ease: u0 } },
                },
                children: e,
              }),
              ` `,
            ],
          },
          e,
        ),
      ),
    });
  };
function _0({ b: e, lines: t, ...n }) {
  return H.jsx(`section`, {
    className: `scene build`,
    ...n,
    children: H.jsx(`div`, {
      className: `hold`,
      children: H.jsxs(`div`, {
        className: `copy`,
        children: [
          H.jsx(g0, { lines: t }),
          H.jsxs(`p`, {
            className: `lead`,
            children: [H.jsxs(`strong`, { children: [e.name, `.`] }), ` `, e.what],
          }),
          H.jsxs(`div`, {
            className: `result`,
            children: [H.jsx(`h3`, { children: e.result }), H.jsx(`p`, { children: e.event })],
          }),
          (e.demo || e.code) &&
            H.jsxs(`p`, {
              className: `links`,
              children: [
                e.demo && H.jsx(`a`, { href: e.demo, children: `Watch the demo` }),
                e.code && H.jsx(`a`, { href: e.code, children: `Read the code` }),
              ],
            }),
        ],
      }),
    }),
  });
}
C_.createRoot(document.getElementById(`root`)).render(
  H.jsx(function () {
    let e = (function () {
        !np.current && ip();
        let [e] = f.useState(tp.current);
        return e;
      })(),
      t = f.useRef(null),
      n = f.useRef(null),
      r = f.useRef(null),
      i = f.useRef(null),
      a = f.useRef([]),
      o = f.useRef([]),
      [s, c] = f.useState(-1),
      [l, u] = f.useState(0),
      [d, p] = f.useState(!1),
      [m, h] = f.useState(0),
      [g, _] = f.useState(!1),
      [v, y] = f.useState(!1);
    f.useEffect(() => {
      let s,
        l = ({ s: e, cam: t, V: n, room: s, soft: c, setFace: l }) => {
          let u = Math.min(4, Math.floor(e)),
            d = s.who + +(s.focus > 0.5),
            [f, p] = m0(
              e > 0.7 && e < 1.02
                ? f0[1] + d * 0.75
                : e >= 1.02 && e < 1.9
                  ? 26.25
                  : f0[u] + (f0[u + 1] - f0[u]) * (e - u),
            );
          (i.current.textContent !== f && (i.current.textContent = f), l(p), r.current?.at(e));
          let m = innerWidth,
            h = innerHeight,
            g = h * t.z,
            _ = e < 0.2;
          a.current.forEach((e, r) => {
            if (!e || ((e.style.visibility = _ ? `` : `hidden`), !_)) return;
            let [i, a] = n.cells[r];
            ((e.style.width = `${0.176 * g}px`),
              (e.style.height = `${0.15 * g}px`),
              (e.style.transform = `translate(${m / 2 + (i * n0[0] - 0.088 - t.x) * g}px, ${h / 2 - (-0.045 - (a + 0.5) * n0[1] + 0.071 - t.y) * g}px)`));
          });
          let v = e > 0.84 && e < 1.6,
            [y, b, x] = s.cam,
            S = h / x,
            C = T1((941 / x - 1) / 0.4),
            w = C * C * (3 - 2 * C);
          o.current.forEach((t, r) => {
            if (!t || ((t.style.visibility = v ? `` : `hidden`), !v)) return;
            let i = h0[r] - 0.36 * ((y - 836) * 0.045 + c[0] * 6) * w,
              a = 716 - 0.36 * ((b - 470) * 0.03 + c[1] * 3) * w;
            ((t.style.transform = `translate(${m / 2 + (i - y) * S}px, ${h / 2 + (a - b) * S}px) translate(-50%, -50%) scale(${S})`),
              (t.style.opacity =
                T1((e - 0.84) * 9) *
                T1((1.5 - e) * 3) *
                (1 - s.focus * (n.tall ? 1 : 0.78 * T1(Math.abs(s.who - r))))));
          });
        };
      try {
        s = a0(t.current, { still: e, onFrame: l });
      } catch (e) {
        (console.warn(`SaiTama: drawing without WebGL.`, e),
          y(!0),
          (s = { go() {}, snap() {}, hover() {}, sketch() {}, stop() {} }));
      }
      ((n.current = s), s.sketch(0));
      let u = [...document.querySelectorAll(`.scene`)],
        d = () => {
          let e = innerHeight,
            t = 0,
            n = [];
          return (
            u.forEach((r, i) => {
              let a = r.getBoundingClientRect();
              ((n[i] = T1(-a.top / Math.max(1, a.height - e))),
                a.top <= 0 && (t = i + T1(i === 0 ? -a.top / a.height : (e - a.bottom) / e)));
              let o = i === 0 ? T1(1 + a.top / (e * 0.42)) : i === 5 ? 1 : T1(1.1 - 2.4 * (1 - a.bottom / e));
              ((r.firstChild.style.opacity = o), (r.firstChild.style.visibility = o ? `` : `hidden`));
            }),
            (t = Math.min(5, t)),
            (n[5] = T1(n[5])),
            h(t),
            c(t < 0.8 ? -1 : Math.min(5, Math.floor(n[1] * 5.999 + 0.24)) - 1),
            [t, n]
          );
        },
        f = () => s.go(...d());
      return (
        s.snap(...d()),
        addEventListener(`scroll`, f, { passive: !0 }),
        addEventListener(`resize`, f),
        () => {
          (removeEventListener(`scroll`, f), removeEventListener(`resize`, f), s.stop());
        }
      );
    }, [e]);
    let b = f.useRef(!1);
    f.useEffect(() => {
      (b.current && n.current?.sketch(l), (b.current = !0));
    }, [l]);
    let x = m > 3.6 && m < 4.4;
    (f.useEffect(() => {
      x && n.current?.sketch(l);
    }, [x]),
      f.useEffect(() => {
        if (d || e || !x) return;
        let t = setInterval(() => u((e) => (e + 1) % c0.length), 7600);
        return () => clearInterval(t);
      }, [d, x, e]),
      f.useEffect(() => () => r.current?.stop(), []));
    let S = () => {
        ((r.current ||= (function () {
          let e = new (window.AudioContext || window.webkitAudioContext)(),
            t = e.sampleRate * 4,
            n = e.createBuffer(2, t, e.sampleRate);
          for (let e = 0; e < 2; e++) {
            let r = n.getChannelData(e),
              i = 0;
            for (let e = 0; e < t; e++) {
              let t = Math.random() * 2 - 1;
              ((i = i * 0.97 + t * 0.03),
                (r[e] = t * 0.16 + i * 1.6 + (Math.random() > 0.9994 ? (Math.random() - 0.5) * 0.9 : 0)));
            }
            for (let e = 0; e < 4e3; e++) r[e] = r[e] * (e / 4e3) + r[t - 4e3 + e] * (1 - e / 4e3);
          }
          let r = e.createBufferSource(),
            i = e.createBiquadFilter(),
            a = e.createGain();
          ((r.buffer = n),
            (r.loop = !0),
            (r.loopEnd = 4 - 4e3 / e.sampleRate),
            (i.type = `lowpass`),
            (i.frequency.value = 3e3),
            (a.gain.value = 0),
            r.connect(i).connect(a).connect(e.destination),
            r.start());
          let o = !1,
            s = 0,
            c = () => {
              let t = e.currentTime,
                n = [0, 1, 0.35, 1, 1, 0][Math.round(s)];
              (i.frequency.setTargetAtTime(n > 0.5 ? 620 : 3600, t, 0.5),
                a.gain.setTargetAtTime(o ? (s > 4.4 ? 0.02 : n > 0.5 ? 0.2 : 0.13) : 0, t, 0.4));
            };
          return {
            toggle(t) {
              ((o = t), e.resume(), c());
            },
            at(e) {
              Math.abs(e - s) > 0.08 && ((s = e), c());
            },
            stop() {
              e.close();
            },
          };
        })()),
          r.current.at(m),
          r.current.toggle(!g),
          _(!g));
      },
      C = (t) => {
        let n = document.querySelector(`#team`).getBoundingClientRect();
        scrollTo({
          top: n.top + scrollY + ((t + 1.3) / 5.999) * (n.height - innerHeight),
          behavior: e ? `instant` : `smooth`,
        });
      },
      w = s0[s];
    return H.jsxs(_h, {
      reducedMotion: `user`,
      children: [
        H.jsx(`div`, { className: `poster`, "aria-hidden": `true` }),
        H.jsx(`canvas`, { ref: t, "aria-hidden": `true`, className: v ? `plain` : `` }),
        H.jsxs(`header`, {
          className: m > 4.55 && !v ? `day` : ``,
          children: [
            H.jsx(`a`, {
              className: `word`,
              href: `#top`,
              "aria-label": `SaiTama, back to the top`,
              "data-shown": (m > 0.3 && m < 4.6) || v || void 0,
              children: `SaiTama`,
            }),
            H.jsx(`span`, { ref: i, className: `time`, "aria-hidden": `true` }),
            H.jsxs(`nav`, {
              "aria-label": `Main`,
              children: [
                H.jsx(`a`, { href: `#team`, children: `Team` }),
                H.jsx(`a`, { href: `#work`, children: `Work` }),
                H.jsx(`a`, { href: `#contact`, children: `Contact` }),
                H.jsxs(`button`, {
                  onClick: S,
                  "aria-pressed": g,
                  children: [H.jsx(`span`, { children: `Rain` }), ` `, g ? `on` : `off`],
                }),
              ],
            }),
          ],
        }),
        !v &&
          H.jsx(`div`, {
            className: `lit`,
            children: s0.map((e, t) =>
              H.jsx(
                `button`,
                {
                  ref: (e) => {
                    a.current[t] = e;
                  },
                  onPointerEnter: () => n.current.hover(t),
                  onPointerLeave: () => n.current.hover(-1),
                  onFocus: () => n.current.hover(t),
                  onBlur: () => n.current.hover(-1),
                  onClick: () => C(t),
                  "aria-label": `Meet ${e.name}`,
                  children: H.jsx(`span`, { children: p0(e) }),
                },
                e.name,
              ),
            ),
          }),
        !v &&
          H.jsx(`div`, {
            className: `chairs`,
            children: s0.map((e, t) =>
              H.jsx(
                `button`,
                {
                  ref: (e) => {
                    o.current[t] = e;
                  },
                  tabIndex: -1,
                  "aria-hidden": `true`,
                  onPointerEnter: () => n.current.hover(t),
                  onPointerLeave: () => n.current.hover(-1),
                  onClick: () => C(t),
                  children: p0(e),
                },
                e.name,
              ),
            ),
          }),
        H.jsxs(`main`, {
          children: [
            H.jsx(`section`, {
              className: `scene hero`,
              id: `top`,
              children: H.jsxs(`div`, {
                className: `hold`,
                children: [
                  H.jsx(`h1`, { className: v ? `` : `sr`, children: `SaiTama` }),
                  H.jsxs(`div`, {
                    className: `foot`,
                    children: [
                      H.jsx(g0, { as: `p`, lines: [`Everyone else`, `has gone home.`], delay: e ? 0 : 0.25 }),
                      H.jsx(S_.p, {
                        initial: { opacity: 0 },
                        animate: { opacity: 1 },
                        transition: { duration: 1.2, delay: 0.7 },
                        children: `Five lights are still on. We are five full-stack engineers who enter hackathons together, and we will take a problem from any field.`,
                      }),
                    ],
                  }),
                ],
              }),
            }),
            H.jsx(`section`, {
              className: `scene people`,
              id: `team`,
              children: H.jsxs(`div`, {
                className: `hold`,
                "data-side": s < 2 ? `right` : `left`,
                children: [
                  H.jsx(hh, {
                    mode: `wait`,
                    initial: !1,
                    children: w
                      ? H.jsxs(
                          S_.article,
                          {
                            initial: `a`,
                            animate: `b`,
                            exit: `c`,
                            variants: {
                              b: { transition: { staggerChildren: 0.07 } },
                              c: { opacity: 0, transition: { duration: 0.18 } },
                            },
                            children: [
                              H.jsx(`h2`, {
                                children: w.name
                                  .split(` `)
                                  .map((e) =>
                                    H.jsxs(
                                      `span`,
                                      {
                                        className: `mask`,
                                        children: [
                                          H.jsx(S_.span, {
                                            variants: {
                                              a: { y: `108%` },
                                              b: { y: 0, transition: { duration: 0.9, ease: u0 } },
                                            },
                                            children: e,
                                          }),
                                          ` `,
                                        ],
                                      },
                                      e,
                                    ),
                                  ),
                              }),
                              [
                                H.jsxs(
                                  `p`,
                                  { className: `now`, children: [w.role && `${w.role}. `, w.now] },
                                  `n`,
                                ),
                                H.jsx(`p`, { className: `lead`, children: w.line }, `l`),
                                H.jsx(`p`, { children: w.solved }, `s`),
                                H.jsxs(
                                  `a`,
                                  {
                                    href: w.url,
                                    target: `_blank`,
                                    rel: `noreferrer`,
                                    children: [
                                      `See `,
                                      w.name.split(` `).slice(0, -1).join(` `),
                                      ` on LinkedIn`,
                                    ],
                                  },
                                  `a`,
                                ),
                              ].map((e) =>
                                H.jsx(
                                  S_.div,
                                  {
                                    variants: {
                                      a: { opacity: 0, y: 18 },
                                      b: { opacity: 1, y: 0, transition: { duration: 0.8, ease: u0 } },
                                    },
                                    children: e,
                                  },
                                  e.key,
                                ),
                              ),
                            ],
                          },
                          s,
                        )
                      : H.jsx(
                          S_.div,
                          {
                            className: `intro`,
                            exit: { opacity: 0, transition: { duration: 0.2 } },
                            initial: { opacity: 0 },
                            animate: { opacity: 1 },
                            children: H.jsx(g0, { lines: [`One desk.`, `Nobody has just one job.`] }),
                          },
                          `all`,
                        ),
                  }),
                  H.jsx(`ol`, {
                    className: `five`,
                    children: s0.map((e, t) =>
                      H.jsx(
                        `li`,
                        {
                          children: H.jsxs(`button`, {
                            "aria-current": s === t || void 0,
                            onClick: () => C(t),
                            children: [
                              p0(e),
                              s === t &&
                                H.jsx(S_.i, { layoutId: `now`, transition: { duration: 0.6, ease: u0 } }),
                            ],
                          }),
                        },
                        e.name,
                      ),
                    ),
                  }),
                ],
              }),
            }),
            H.jsx(_0, {
              b: l0[0],
              id: `work`,
              lines: [`The streetlight is out.`, `Nobody wants to`, `fill in a form.`],
            }),
            H.jsx(_0, {
              b: l0[1],
              lines: [`It is 3 am, the servers`, `are down and you are`, `half asleep.`],
            }),
            H.jsx(`section`, {
              className: `scene any`,
              id: `problems`,
              children: H.jsx(`div`, {
                className: `hold`,
                children: H.jsxs(`div`, {
                  className: `copy`,
                  children: [
                    H.jsx(g0, { lines: [`Same five people.`, `Any problem.`] }),
                    H.jsx(`ul`, {
                      className: `picks`,
                      children: c0.map((e, t) =>
                        H.jsx(
                          `li`,
                          {
                            children: H.jsxs(`button`, {
                              "aria-pressed": l === t,
                              onClick: () => {
                                (p(!0), l === t && n.current.sketch(t), u(t));
                              },
                              children: [
                                e.title,
                                l === t &&
                                  H.jsx(S_.i, { layoutId: `pick`, transition: { duration: 0.6, ease: u0 } }),
                              ],
                            }),
                          },
                          e.title,
                        ),
                      ),
                    }),
                    H.jsx(hh, {
                      mode: `wait`,
                      initial: !1,
                      children: H.jsxs(
                        S_.p,
                        {
                          className: `what`,
                          initial: { opacity: 0, y: 8 },
                          animate: { opacity: 1, y: 0 },
                          exit: { opacity: 0, transition: { duration: 0.12 } },
                          transition: { duration: 0.5, ease: u0 },
                          children: [
                            c0[l].text,
                            ` `,
                            H.jsxs(`strong`, { children: [`Built by `, c0[l].by, `.`] }),
                          ],
                        },
                        l,
                      ),
                    }),
                  ],
                }),
              }),
            }),
            H.jsx(`section`, {
              className: `scene end`,
              id: `contact`,
              children: H.jsxs(`div`, {
                className: `hold`,
                children: [
                  H.jsxs(`blockquote`, {
                    "data-on": m > 4.72 || void 0,
                    children: [
                      H.jsx(g0, { as: `p`, lines: [`Even when we lose,`, `we want to lose as finalists.`] }),
                      H.jsx(`cite`, { children: `Keshav Jha, team leader` }),
                    ],
                  }),
                  H.jsxs(`div`, {
                    className: `foot`,
                    children: [
                      H.jsx(`p`, {
                        children: `Running a hackathon, or stuck on something that should be easier? Tell us about it.`,
                      }),
                      H.jsx(`a`, {
                        className: `btn`,
                        href: s0[0].url,
                        target: `_blank`,
                        rel: `noreferrer`,
                        children: `Message Keshav on LinkedIn`,
                      }),
                    ],
                  }),
                ],
              }),
            }),
          ],
        }),
      ],
    });
  }, {}),
);
