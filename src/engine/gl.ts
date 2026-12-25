// WebGL2 plumbing of `a0`: programs (`a`, `o`, `s`), the full-screen triangle,
// textures (`p`) and the two scene framebuffers (`oe`, `se`).
import { VERTEX } from "@/engine/shaders/common";
import type { Uniforms } from "@/engine/types";

/** Highest device pixel ratio the canvas draws at. */
export const MAX_PIXEL_RATIO = 1.75;

export type Program = {
  program: WebGLProgram;
  vertex: WebGLShader;
  fragment: WebGLShader;
  /** Read once the program has linked; null until then. */
  uniforms: Uniforms | null;
};

function compileShader(
  gl: WebGL2RenderingContext,
  type: GLenum,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("createShader failed");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * Starts compiling and linking a program. Doesn't wait for the result: ask
 * `programReady` on later frames.
 */
export function compileProgram(
  gl: WebGL2RenderingContext,
  fragmentSource: string,
): Program {
  const program = gl.createProgram();
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  return { program, vertex, fragment, uniforms: null };
}

/**
 * True once `program` has linked, reading its uniforms the first time. False
 * while `KHR_parallel_shader_compile` says it is still compiling, or while the
 * context is lost. Throws with the logs when the link failed.
 */
export function programReady(
  gl: WebGL2RenderingContext,
  entry: Program,
  parallel: KHR_parallel_shader_compile | null,
): boolean {
  if (entry.uniforms) return true;
  const { program, fragment } = entry;
  if (
    parallel &&
    !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
  )
    return false;
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (gl.isContextLost()) return false;
    throw new Error(
      `${gl.getProgramInfoLog(program)}${gl.getShaderInfoLog(fragment)}`,
    );
  }
  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  const count: number = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const info = gl.getActiveUniform(program, i);
    if (!info) continue;
    const name = info.name.replace("[0]", "");
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  entry.uniforms = uniforms;
  return true;
}

export function deleteProgram(
  gl: WebGL2RenderingContext,
  entry: Program,
): void {
  gl.deleteProgram(entry.program);
  gl.deleteShader(entry.vertex);
  gl.deleteShader(entry.fragment);
}

/** The full-screen triangle every pass draws, bound to attribute 0. */
export function createTriangle(gl: WebGL2RenderingContext): WebGLBuffer {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return buffer;
}

export type Textures = {
  /**
   * Uploads `source` as texture `name`, creating it the first time. Without a
   * source it holds one pixel of `[8, 14, 26, 0]` until the image arrives.
   */
  upload(name: string, source?: TexImageSource, mipmap?: boolean): void;
  get(name: string): WebGLTexture | null;
  /** Deletes every texture made here. */
  dispose(): void;
};

export function createTextures(gl: WebGL2RenderingContext): Textures {
  const textures = new Map<string, WebGLTexture>();
  return {
    upload(name, source, mipmap = false) {
      let texture = textures.get(name);
      if (!texture) {
        texture = gl.createTexture();
        textures.set(name, texture);
      }
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (source) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          source,
        );
      } else {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array([8, 14, 26, 0]),
        );
      }
      if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    get(name) {
      return textures.get(name) ?? null;
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      textures.clear();
    },
  };
}

/** One scene render target: a texture with mipmaps and its framebuffer. */
export type Target = { texture: WebGLTexture; framebuffer: WebGLFramebuffer };

export function createTargets(gl: WebGL2RenderingContext): [Target, Target] {
  const make = (): Target => ({
    texture: gl.createTexture(),
    framebuffer: gl.createFramebuffer(),
  });
  return [make(), make()];
}

/** Reallocates both targets at `width` by `height`. */
export function sizeTargets(
  gl: WebGL2RenderingContext,
  targets: readonly Target[],
  width: number,
  height: number,
): void {
  for (const target of targets) {
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      width,
      height,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      target.texture,
      0,
    );
  }
}

export function deleteTargets(
  gl: WebGL2RenderingContext,
  targets: readonly Target[],
): void {
  for (const target of targets) {
    gl.deleteTexture(target.texture);
    gl.deleteFramebuffer(target.framebuffer);
  }
}

/**
 * Drawing size for a viewport of `width` by `height` CSS pixels (`se`): the
 * device pixel ratio, capped at 1.75, times the governor's scale; at least 2.
 */
export function drawingSize(
  width: number,
  height: number,
  pixelRatio: number,
  scale: number,
): { width: number; height: number } {
  const ratio = Math.min(pixelRatio || 1, MAX_PIXEL_RATIO) * scale;
  return {
    width: Math.max(2, Math.round(width * ratio)),
    height: Math.max(2, Math.round(height * ratio)),
  };
}
