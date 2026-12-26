// Copied exactly from the design. Shader text is the design: don't edit it.

/** `i1`: shared header of every fragment shader. Noise, box, rain helpers. */
export const SHADER_HEADER = `#version 300 es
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
`;

/** `a1`: the sharpening sampler, placed after SHADER_HEADER. */
export const CRISP = `
vec3 crisp(sampler2D s, vec2 u, float a){ vec2 e = 1. / vec2(textureSize(s, 0)); vec3 c = texture(s, u).rgb; vec3 b = (texture(s, u + vec2(e.x, 0)).rgb + texture(s, u - vec2(e.x, 0)).rgb + texture(s, u + vec2(0, e.y)).rgb + texture(s, u - vec2(0, e.y)).rgb) * .25; return max(c + (c - b) * a, 0.); }
`;

/** Vertex shader of the full-screen triangle, shared by every program. */
export const VERTEX = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
