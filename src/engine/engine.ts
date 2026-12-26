// The engine `a0` of the reference, without its five scenes: programs,
// paintings, the two scene targets, the frame loop `Se` and the glass pass.
// Scenes plug in through SCENES; a slot without one draws the night placeholder.
import { ART, WAVES, decodeArt, type ArtName } from "@/engine/assets";
import {
  GOVERNOR_START,
  LIGHTNING_START,
  approach,
  blendFor,
  lightning,
  nextScale,
  smoothStory,
  type StoryState,
} from "@/engine/frame";
import {
  compileProgram,
  createTargets,
  createTextures,
  createTriangle,
  deleteProgram,
  deleteTargets,
  drawingSize,
  programReady,
  sizeTargets,
  type Program,
} from "@/engine/gl";
import { facadeCamera, layoutFor, roomCamera } from "@/engine/layout";
import { SCENES, SLOTS } from "@/engine/scenes";
import { PLACEHOLDER } from "@/engine/scenes/placeholder";
import { GLASS } from "@/engine/shaders/glass";
import type {
  Engine,
  EngineOptions,
  Scene,
  SceneContext,
  SceneInstance,
  SceneName,
  Slot,
  StageView,
  Uniforms,
} from "@/engine/types";
import { createWipe } from "@/engine/wipe";
import { clockHours, formatClock } from "@/lib/clock";
import { clamp } from "@/lib/math";
import type { PerScene } from "@/lib/story";

/** Shader time in still mode. */
const STILL_TIME = 40;
/** For canvas text when `body` has no computed font. */
const FALLBACK_FONT = "sans-serif";

type ProgramKey = "glass" | "placeholder" | SceneName;

/** Throws when WebGL2 isn't available. */
export function startEngine(
  canvas: HTMLCanvasElement,
  options: EngineOptions,
): Engine {
  const { still, onFrame, onFail } = options;
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  if (!gl) throw new Error("WebGL2 is not available");
  // The pointer wipe on the street scene's fogged glass. Made before any GL
  // object, so a missing 2D canvas throws with nothing to release.
  const wipe = createWipe(canvas.ownerDocument);
  const fontFamily =
    getComputedStyle(canvas.ownerDocument.body).fontFamily || FALLBACK_FONT;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");

  // Programs, made on first use and read once linked.
  const sources: Partial<Record<ProgramKey, string>> = { glass: GLASS };
  const registered: Partial<Record<SceneName, Scene>> = {};
  for (const name of SLOTS) {
    const scene = SCENES[name];
    if (scene) {
      if (registered[name]) continue;
      registered[name] = scene;
      sources[name] = scene.fragment;
    } else {
      sources.placeholder = PLACEHOLDER;
    }
  }
  const keys = Object.keys(sources) as ProgramKey[];
  const programs: Partial<Record<ProgramKey, Program>> = {};
  const keyFor = (slot: number): "placeholder" | SceneName => {
    const name = SLOTS[slot];
    return registered[name] ? name : "placeholder";
  };
  /** Makes the program if needed; true once it has linked. Throws on a failed link. */
  const ready = (key: ProgramKey): boolean => {
    let entry = programs[key];
    if (!entry) {
      const source = sources[key];
      if (source === undefined) return false;
      entry = programs[key] = compileProgram(gl, source);
    }
    return programReady(gl, entry, parallel);
  };
  const linked = (slot: Slot): boolean => !!programs[keyFor(slot)]?.uniforms;

  // Every GL object the engine owns besides programs. Nothing here throws; the
  // rest of setup is guarded and releases these if it does.
  const buffer = createTriangle(gl);
  const textures = createTextures(gl);
  const targets = createTargets(gl);

  let stopped = false;
  let failed = false;
  let dirty = true;
  let loaded = false;

  // Paintings: a dark pixel until each loads. Stop cancels the downloads still
  // running and drops anything that arrives later.
  const pending = new Set<HTMLImageElement>();
  const load = (name: ArtName): Promise<void> => {
    textures.upload(name);
    const { image, bitmap } = decodeArt(ART[name]);
    pending.add(image);
    return bitmap
      .then((decoded) => {
        if (!stopped) {
          textures.upload(name, decoded, true);
          dirty = true;
        }
        decoded.close();
      })
      .catch(() => {})
      .finally(() => {
        pending.delete(image);
      });
  };
  const loadWave = (wave: number): Promise<void> =>
    stopped
      ? Promise.resolve()
      : Promise.all(WAVES[wave].map(load)).then(() => {});
  /** Starts the three waves; the first frame waits for the first. */
  const loadAll = (): Promise<void> => {
    const wave1 = loadWave(0);
    wave1.then(() => {
      loaded = true;
    });
    wave1
      .then(() => loadWave(1))
      .then(() => {
        loadWave(2);
      });
    return wave1;
  };

  // Scenes.
  const context: SceneContext = {
    gl,
    still,
    fontFamily,
    setTexture(name, source, mipmap) {
      if (!stopped) textures.upload(name, source, mipmap);
    },
    invalidate() {
      dirty = true;
    },
  };
  const instances: Partial<Record<SceneName, SceneInstance>> = {};

  // Scene targets and their size.
  let width = 1;
  let height = 1;
  let governor = GOVERNOR_START;
  let layout = layoutFor(1, 1);
  let view: StageView = {
    width: 1,
    height: 1,
    shownWidth: 1,
    shownHeight: 1,
  };
  const resize = (): void => {
    const viewWidth = window.innerWidth;
    const viewHeight = window.innerHeight;
    layout = layoutFor(viewWidth, viewHeight);
    view = {
      width: viewWidth,
      height: viewHeight,
      shownWidth: canvas.clientWidth || viewWidth,
      shownHeight: canvas.clientHeight || viewHeight,
    };
    ({ width, height } = drawingSize(
      viewWidth,
      viewHeight,
      window.devicePixelRatio,
      governor.scale,
    ));
    canvas.width = width;
    canvas.height = height;
    sizeTargets(gl, targets, width, height);
    dirty = true;
  };

  // Story, pointer, lamps, clock.
  let target: StoryState = { s: 0, q: [0, 0, 0, 0, 0, 0] };
  let current: StoryState = { s: 0, q: [0, 0, 0, 0, 0, 0] };
  const pointer: [number, number] = [0, 0];
  const soft: [number, number] = [0, 0];
  let hovered = -1;
  const lamp = [0, 0, 0, 0, 0];
  let time = 0;
  let last = 0;
  let frameId = 0;
  let firstTime = 0;
  let elapsed = 0;
  let flash = LIGHTNING_START;

  /** `ye`: use a program and set T, R, M and flash. */
  const bindProgram = (entry: Program): Uniforms => {
    const u = entry.uniforms ?? {};
    gl.useProgram(entry.program);
    gl.uniform1f(u.T ?? null, time);
    gl.uniform2f(u.R ?? null, width, height);
    if (u.M) gl.uniform2f(u.M, soft[0], soft[1]);
    if (u.flash) gl.uniform1f(u.flash, flash.flash);
    return u;
  };
  /** `be`: draw the triangle into `framebuffer`, or the canvas for null. */
  const draw = (framebuffer: WebGLFramebuffer | null): void => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  /** `xe`: draw one slot into `framebuffer`, with `face` on the desk clock. */
  const drawSlot = (
    slot: Slot,
    framebuffer: WebGLFramebuffer,
    face: string,
  ): void => {
    const key = keyFor(slot);
    const entry = programs[key];
    if (!entry) return;
    const uniforms = bindProgram(entry);
    const scene = key === "placeholder" ? undefined : registered[key];
    const instance = key === "placeholder" ? undefined : instances[key];
    if (scene && instance) {
      scene.textures.forEach((name, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures.get(name));
        gl.uniform1i(uniforms[`t_${name}`] ?? null, unit);
      });
      instance.draw(uniforms, {
        slot,
        time,
        elapsed,
        still,
        s: current.s,
        q: current.q,
        layout,
        lamp,
        face,
      });
    }
    draw(framebuffer);
  };

  /** `Se`, after the request for the next frame. */
  const step = (now: number): void => {
    const raw = Math.min(1, (now - last) / 1e3 || 0.016);
    const dt = Math.min(0.05, raw);
    last = now;
    firstTime ||= now;
    const fallback = clamp(Math.round(current.s), 0, 5);
    const glassReady = ready("glass");
    const slotReady = ready(keyFor(fallback));
    if (!glassReady || !slotReady || !loaded) return;
    for (const key of keys) {
      if (!ready(key)) {
        dirty = true;
        break;
      }
    }
    if (!canvas.dataset.on) canvas.dataset.on = "1";

    const smoothed = smoothStory(current, target, dt, still);
    current = smoothed.story;
    if (still && !dirty && smoothed.moved < 1e-4) return;
    dirty = false;
    if (still) {
      time = STILL_TIME;
    } else {
      time += dt;
      elapsed += raw;
      for (let i = 0; i < 2; i++)
        soft[i] = approach(soft[i], pointer[i], 3, dt);
      flash = lightning(flash, time, dt, Math.random);
    }
    lamp.forEach((value, i) => {
      const lit = +(i === hovered);
      // Still mode draws once per change, so there is no fade to play.
      lamp[i] = still ? lit : approach(value, lit, 9, dt);
    });
    if (wipe.fade(dt)) textures.upload("wipe", wipe.canvas);

    const blend = blendFor(current.s, linked, fallback);
    if (blend.again) dirty = true;
    const room = roomCamera(layout, current.q[1], still);
    // One clock for the header and the desk, so they always agree.
    const clock = formatClock(clockHours(blend.s, room));
    onFrame?.({
      s: blend.s,
      layout,
      // From the story the scenes draw with, so buttons and picture agree.
      cam: facadeCamera(0, { s: current.s, q5: current.q[5], still }, layout),
      room,
      clock,
      view,
      pointer: soft,
    });
    drawSlot(blend.a, targets[0].framebuffer, clock.face);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (blend.transition) {
      drawSlot(blend.b, targets[1].framebuffer, clock.face);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[1].texture);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    const glass = programs.glass;
    if (!glass) return;
    const u = bindProgram(glass);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
    gl.uniform1i(u.A ?? null, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, targets[+blend.transition].texture);
    gl.uniform1i(u.B ?? null, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, textures.get("wipe"));
    gl.uniform1i(u.t_wipe ?? null, 2);
    gl.uniform1f(u.k ?? null, blend.k);
    gl.uniform1f(u.enter ?? null, blend.enter);
    gl.uniform2f(u.fog ?? null, blend.fog[0], blend.fog[1]);
    gl.uniform2f(u.wet ?? null, blend.wet[0], blend.wet[1]);
    gl.uniform1f(u.dawn ?? null, blend.dawn);
    draw(null);

    if (!still) {
      const next = nextScale(governor, dt, now - firstTime);
      governor = { count: next.count, scale: next.scale };
      if (next.resize) resize();
    }
  };

  const fail = (error: unknown): void => {
    failed = true;
    cancelAnimationFrame(frameId);
    onFail(error);
  };
  const frame = (now: number): void => {
    if (stopped || failed) return;
    frameId = requestAnimationFrame(frame);
    if (document.hidden) return;
    try {
      step(now);
    } catch (error) {
      fail(error);
    }
  };

  /** Wipes the street's glass at a point of the viewport. Never in still mode. */
  const wipeAt = (x: number, y: number): void => {
    if (still) return;
    if (Math.abs(current.s - 2) < 0.45) {
      // By the canvas's shown size: a phone's address bar changes innerHeight.
      wipe.paint(x / view.shownWidth, y / view.shownHeight);
    } else {
      wipe.reset();
    }
  };
  /** `we`: the pointer moves the view a little, and a mouse or pen wipes. */
  const onPointerMove = (event: PointerEvent): void => {
    pointer[0] = (event.clientX / window.innerWidth) * 2 - 1;
    pointer[1] = (event.clientY / window.innerHeight) * 2 - 1;
    if (event.pointerType !== "touch") wipeAt(event.clientX, event.clientY);
  };
  /**
   * A finger wipes from here: the browser cancels its pointer once the page
   * scrolls, but touchmove keeps coming.
   */
  const onTouchMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (touch) wipeAt(touch.clientX, touch.clientY);
  };
  /** Each touch is its own stroke, not joined to the last one. */
  const onTouchStart = (): void => wipe.reset();
  /** The objects left are dead: stop drawing, so the page falls back to 001. */
  const onContextLost = (event: Event): void => {
    event.preventDefault();
    if (!stopped && !failed) fail(new Error("WebGL context lost"));
  };

  /** Releases everything made so far. Safe to call at any point after setup began. */
  const release = (): void => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frameId);
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    canvas.removeEventListener("webglcontextlost", onContextLost);
    pending.forEach((image) => {
      image.src = "";
    });
    pending.clear();
    for (const instance of Object.values(instances)) instance.dispose();
    textures.dispose();
    deleteTargets(gl, targets);
    for (const entry of Object.values(programs)) deleteProgram(gl, entry);
    gl.deleteBuffer(buffer);
  };

  let first: Promise<void>;
  try {
    textures.upload("wipe", wipe.canvas);
    first = loadAll();
    for (const name of SLOTS) {
      const scene = registered[name];
      if (scene && !instances[name]) instances[name] = scene.create(context);
    }
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    canvas.addEventListener("webglcontextlost", onContextLost);
    frameId = requestAnimationFrame(frame);
  } catch (error) {
    release();
    throw error;
  }

  return {
    first,
    go(s: number, q: PerScene<number>) {
      target = { s: still ? Math.round(s) : s, q };
      dirty = true;
    },
    snap(s: number, q: PerScene<number>) {
      const at = still ? Math.round(s) : s;
      target = { s: at, q };
      current = { s: at, q: [q[0], q[1], q[2], q[3], q[4], q[5]] };
      dirty = true;
    },
    hover(index: number) {
      hovered = index;
      dirty = true;
    },
    stop: release,
  };
}
