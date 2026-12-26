import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  EngineFrame,
  Scene,
  SceneContext,
  SceneFrame,
  SceneName,
} from "@/engine/types";

// Paintings resolve when a test says so; every slot gets a stand-in scene.
const hoisted = vi.hoisted(() => ({
  decodes: [] as {
    url: string;
    image: { src: string };
    resolve: (bitmap: ImageBitmap) => void;
  }[],
  // Filled before each test.
  scenes: {} as Record<SceneName, Scene>,
}));

vi.mock("@/engine/assets", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/engine/assets")>();
  return {
    ...actual,
    decodeArt: (url: string) => {
      const image = { src: url };
      const bitmap = new Promise<ImageBitmap>((resolve) => {
        hoisted.decodes.push({ url, image, resolve });
      });
      return { image: image as HTMLImageElement, bitmap };
    },
  };
});
vi.mock("@/engine/scenes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/engine/scenes")>();
  return { ...actual, SCENES: hoisted.scenes };
});

import { startEngine } from "@/engine/engine";
import { drawingSize } from "@/engine/gl";
import { facadeCamera, layoutFor, roomCamera } from "@/engine/layout";

const SCENE_NAMES = ["facade", "room", "street", "call", "desk"] as const;
const ZEROS = [0, 0, 0, 0, 0, 0] as const;
const UNIFORMS = [
  "T",
  "R",
  "M",
  "flash",
  "A",
  "B",
  "t_wipe",
  "k",
  "enter",
  "fog",
  "wet",
  "dawn",
  "t_city",
  "t_sign",
];

type Call = { name: string; args: unknown[] };
type Handle = { kind: string; id: number; name?: string };

/** A WebGL2 context that records every call and every object it makes. */
function fakeGL(
  options: { link?: boolean; compiling?: (program: Handle) => boolean } = {},
) {
  const calls: Call[] = [];
  const created = new Set<Handle>();
  const deleted = new Set<Handle>();
  let id = 0;
  const constant = (name: string): number =>
    [...name].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) % 100000;
  const methods: Record<string, (...args: unknown[]) => unknown> = {
    getExtension: (name) =>
      name === "KHR_parallel_shader_compile"
        ? { COMPLETION_STATUS_KHR: constant("COMPLETION_STATUS_KHR") }
        : null,
    getProgramParameter: (program, pname) => {
      if (pname === constant("COMPLETION_STATUS_KHR"))
        return !options.compiling?.(program as Handle);
      if (pname === constant("ACTIVE_UNIFORMS")) return UNIFORMS.length;
      if (pname === constant("LINK_STATUS")) return options.link ?? true;
      return true;
    },
    getActiveUniform: (_program, index) => ({
      name: UNIFORMS[index as number],
    }),
    getUniformLocation: (_program, name) => ({ kind: "location", name }),
    getProgramInfoLog: () => "link failed: ",
    getShaderInfoLog: () => "bad fragment",
    isContextLost: () => false,
  };
  const gl = new Proxy(
    {},
    {
      get(_target, property) {
        if (typeof property !== "string") return undefined;
        if (/^[A-Z0-9_]+$/.test(property)) return constant(property);
        return (...args: unknown[]) => {
          calls.push({ name: property, args });
          if (property in methods) return methods[property](...args);
          if (property.startsWith("create")) {
            const handle = { kind: property.slice(6), id: ++id };
            created.add(handle);
            return handle;
          }
          if (property.startsWith("delete")) {
            deleted.add(args[0] as Handle);
          }
          return undefined;
        };
      },
    },
  );
  const count = (name: string) => calls.filter((c) => c.name === name).length;
  const uniform = (name: string) =>
    calls.filter(
      (c) =>
        c.name.startsWith("uniform") &&
        (c.args[0] as Handle | null)?.name === name,
    );
  return {
    gl: gl as unknown as WebGL2RenderingContext,
    calls,
    created,
    deleted,
    count,
    uniform,
  };
}

/** A 2D context that records calls, for the wipe canvas. */
function fake2D() {
  const calls: string[] = [];
  const context = new Proxy(
    {},
    {
      get(_target, property) {
        if (typeof property !== "string") return undefined;
        return (...args: unknown[]) => {
          calls.push(`${property}(${args.join(",")})`);
        };
      },
      set() {
        return true;
      },
    },
  );
  return { context, calls };
}

let frames: Map<number, FrameRequestCallback>;
let nextFrame: number;
let now: number;
let hidden: boolean;
let gl: ReturnType<typeof fakeGL>;
let webgl2: ReturnType<typeof fakeGL> | null;
let wipe2D: ReturnType<typeof fake2D>;
/** Listeners currently attached, by event type. */
let listeners: Map<string, Set<unknown>>;
const attached = () =>
  [...listeners.entries()]
    .filter(([, set]) => set.size > 0)
    .map(([type]) => type);

function tick(count = 1, step = 16) {
  for (let i = 0; i < count; i++) {
    now += step;
    const due = [...frames.values()];
    frames.clear();
    due.forEach((callback) => callback(now));
  }
}

/** Resolves every painting asked for so far, and lets the next wave start. */
async function loadPaintings() {
  for (let wave = 0; wave < 3; wave++) {
    const pending = hoisted.decodes.splice(0);
    pending.forEach((d) =>
      d.resolve({ close: vi.fn() } as unknown as ImageBitmap),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

function trackListeners(target: EventTarget) {
  const add = target.addEventListener.bind(target);
  const remove = target.removeEventListener.bind(target);
  vi.spyOn(target, "addEventListener").mockImplementation((type, fn, opts) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)?.add(fn);
    add(type, fn, opts);
  });
  vi.spyOn(target, "removeEventListener").mockImplementation(
    (type, fn, opts) => {
      listeners.get(type)?.delete(fn);
      remove(type, fn, opts);
    },
  );
}

const drawn = () => gl.count("drawArrays");
const onFail = vi.fn();

beforeEach(() => {
  frames = new Map();
  nextFrame = 0;
  now = 1000;
  hidden = false;
  listeners = new Map();
  hoisted.decodes.length = 0;
  for (const name of SCENE_NAMES) fakeScene(name);
  onFail.mockReset();
  gl = fakeGL();
  webgl2 = gl;
  wipe2D = fake2D();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal("cancelAnimationFrame", (handle: number) => {
    frames.delete(handle);
  });
  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function (this: HTMLCanvasElement, kind: string) {
      if (kind === "webgl2") return webgl2?.gl ?? null;
      if (kind === "2d") return wipe2D.context;
      return null;
    } as HTMLCanvasElement["getContext"],
  );
  trackListeners(window);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "hidden");
});

function canvas() {
  const element = document.createElement("canvas");
  trackListeners(element);
  return element;
}

describe("drawingSize", () => {
  it("caps the pixel ratio at 1.75 and applies the governor scale", () => {
    expect(drawingSize(1440, 900, 1, 1)).toEqual({ width: 1440, height: 900 });
    expect(drawingSize(390, 844, 3, 1)).toEqual({ width: 683, height: 1477 });
    expect(drawingSize(1440, 900, 2, 0.82)).toEqual({
      width: 2066,
      height: 1291,
    });
  });

  it("treats a missing ratio as 1 and never goes under 2", () => {
    expect(drawingSize(100, 50, 0, 1)).toEqual({ width: 100, height: 50 });
    expect(drawingSize(1, 0, 1, 1)).toEqual({ width: 2, height: 2 });
  });
});

describe("startEngine", () => {
  it("throws when WebGL2 isn't available", () => {
    webgl2 = null;
    expect(() => startEngine(canvas(), { still: false, onFail })).toThrow();
  });

  it("waits for the first wave, then draws a scene and the glass pass", async () => {
    const element = canvas();
    const onFrame = vi.fn();
    const engine = startEngine(element, { still: false, onFail, onFrame });
    tick(3);
    expect(drawn()).toBe(0);
    expect(element.dataset.on).toBeUndefined();
    expect(hoisted.decodes.map((d) => d.url)).toHaveLength(2);

    await loadPaintings();
    await engine.first;
    tick();
    expect(element.dataset.on).toBe("1");
    expect(drawn()).toBe(2);
    expect(onFrame).toHaveBeenCalledTimes(1);
    expect(onFrame.mock.calls[0][0]).toMatchObject({ s: 0, pointer: [0, 0] });
    expect(onFail).not.toHaveBeenCalled();
    engine.stop();
  });

  it("loads the paintings in three waves", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    const names = () =>
      hoisted.decodes.map((d) => d.url.match(/(\w+)[.-]/)?.[1]);
    expect(names()).toEqual(["city", "people"]);
    hoisted.decodes
      .splice(0)
      .forEach((d) => d.resolve({ close() {} } as ImageBitmap));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(names()).toEqual(["room", "train"]);
    hoisted.decodes
      .splice(0)
      .forEach((d) => d.resolve({ close() {} } as ImageBitmap));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(names()).toEqual(["call", "desk", "pencil"]);
    engine.stop();
  });

  it("blends two slots through the glass during a transition", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(2.25, ZEROS);
    tick();
    expect(drawn()).toBe(3);
    const k = gl.uniform("k").at(-1);
    expect(k?.args[1]).toBeCloseTo(0.25, 6);
    expect(gl.uniform("fog").at(-1)?.args.slice(1)).toEqual([0.36, 0]);
    expect(gl.uniform("wet").at(-1)?.args.slice(1)).toEqual([1, 0]);
    expect(gl.uniform("enter").at(-1)?.args[1]).toBe(0);
    expect(gl.uniform("t_wipe").at(-1)?.args[1]).toBe(2);
    engine.stop();
  });

  it("stop() deletes everything it made and removes every listener", async () => {
    const element = canvas();
    const scene = fakeScene("room");
    const engine = startEngine(element, { still: false, onFail });
    await loadPaintings();
    engine.snap(1, ZEROS);
    tick(5);
    window.dispatchEvent(new Event("resize"));
    tick();
    expect(gl.created.size).toBeGreaterThan(0);
    expect(attached().sort()).toEqual([
      "pointermove",
      "resize",
      "touchmove",
      "touchstart",
      "webglcontextlost",
    ]);
    for (const type of ["pointermove", "touchmove", "touchstart"])
      expect(window.addEventListener).toHaveBeenCalledWith(
        type,
        expect.any(Function),
        { passive: true },
      );

    engine.stop();
    const leaked = [...gl.created].filter((h) => !gl.deleted.has(h));
    expect(leaked).toEqual([]);
    const kinds = new Set([...gl.created].map((h) => h.kind));
    expect(kinds).toEqual(
      new Set(["Shader", "Program", "Buffer", "Texture", "Framebuffer"]),
    );
    expect(attached()).toEqual([]);
    expect(frames.size).toBe(0);
    expect(scene.disposed).toHaveBeenCalledTimes(1);
    expect(gl.count("getExtension")).toBe(1);
    expect(gl.calls.some((c) => c.args[0] === "WEBGL_lose_context")).toBe(
      false,
    );
  });

  it("starts, stops and starts again on one canvas", async () => {
    const element = canvas();
    const first = startEngine(element, { still: false, onFail });
    await loadPaintings();
    tick(2);
    first.stop();
    const before = drawn();

    const second = startEngine(element, { still: false, onFail });
    await loadPaintings();
    tick(2);
    expect(drawn()).toBeGreaterThan(before);
    second.stop();
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
    expect(attached()).toEqual([]);
    expect(onFail).not.toHaveBeenCalled();
  });

  it("ignores paintings that load after stop", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    const pending = hoisted.decodes.splice(0);
    engine.stop();
    const uploads = gl.count("texImage2D");
    const bitmap = { close: vi.fn() };
    pending.forEach((d) => d.resolve(bitmap as unknown as ImageBitmap));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(gl.count("texImage2D")).toBe(uploads);
    expect(bitmap.close).toHaveBeenCalled();
    expect(hoisted.decodes).toHaveLength(0);
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
  });

  it("cancels downloads still running when stopped", () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    const running = hoisted.decodes.map((d) => d.image);
    expect(running.map((image) => image.src)).not.toContain("");
    engine.stop();
    expect(running.map((image) => image.src)).toEqual(["", ""]);
  });

  it("treats a lost context as a failure: calls onFail once and stops drawing", async () => {
    const element = canvas();
    const engine = startEngine(element, { still: false, onFail });
    await loadPaintings();
    tick();
    const before = drawn();
    const lost = new Event("webglcontextlost", { cancelable: true });
    element.dispatchEvent(lost);
    expect(lost.defaultPrevented).toBe(true);
    element.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(String(onFail.mock.calls[0][0])).toContain("context lost");
    expect(frames.size).toBe(0);
    tick(3);
    expect(drawn()).toBe(before);
    engine.stop();
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
    expect(attached()).toEqual([]);
  });

  it("releases everything and rethrows when setup fails", async () => {
    // The facade is made first, so it must be disposed; the room then throws.
    const facade = fakeScene("facade");
    hoisted.scenes.room = {
      name: "room",
      fragment: "scene",
      textures: [],
      create() {
        throw new Error("scene broke");
      },
    };
    expect(() => startEngine(canvas(), { still: false, onFail })).toThrow(
      "scene broke",
    );
    expect(gl.created.size).toBeGreaterThan(0);
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
    expect(attached()).toEqual([]);
    expect(frames.size).toBe(0);
    expect(facade.disposed).toHaveBeenCalledTimes(1);
    // Paintings that arrive later upload nothing and start no next wave.
    const uploads = gl.count("texImage2D");
    expect(hoisted.decodes.map((d) => d.image.src)).toEqual(["", ""]);
    hoisted.decodes
      .splice(0)
      .forEach((d) => d.resolve({ close() {} } as ImageBitmap));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(gl.count("texImage2D")).toBe(uploads);
    expect(hoisted.decodes).toHaveLength(0);
  });

  it("calls onFail once when a shader fails to link, without throwing from the frame", async () => {
    gl = fakeGL({ link: false });
    webgl2 = gl;
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    expect(() => tick(4)).not.toThrow();
    expect(onFail).toHaveBeenCalledTimes(1);
    expect(String(onFail.mock.calls[0][0])).toContain("bad fragment");
    expect(drawn()).toBe(0);
    expect(frames.size).toBe(0);
    engine.stop();
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
  });

  it("draws nothing while the tab is hidden", async () => {
    const element = canvas();
    const engine = startEngine(element, { still: false, onFail });
    await loadPaintings();
    hidden = true;
    tick(10);
    expect(drawn()).toBe(0);
    expect(element.dataset.on).toBeUndefined();
    expect(frames.size).toBe(1);
    hidden = false;
    tick();
    expect(drawn()).toBe(2);
    engine.stop();
  });

  it("sends the night camera for the smoothed story, and the view", async () => {
    const scene = fakeScene("facade");
    const frames: EngineFrame[] = [];
    const engine = startEngine(canvas(), {
      still: false,
      onFail,
      onFrame: (frame) => frames.push(frame),
    });
    await loadPaintings();
    tick();
    const layout = layoutFor(1024, 768);
    expect(frames[0].cam).toEqual(layout.night);
    // jsdom has no layout, so the shown height falls back to innerHeight.
    expect(frames[0].view).toEqual({
      width: 1024,
      height: 768,
      shownWidth: 1024,
      shownHeight: 768,
    });

    engine.go(0.5, ZEROS);
    tick();
    const s = scene.draw.mock.calls.at(-1)?.[1].s;
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(0.5);
    expect(frames[1].cam).toEqual(
      facadeCamera(0, { s, q5: 0, still: false }, layout),
    );
    engine.stop();
  });

  it.each([true, false])(
    "sends one clock and room view for the page and the scenes, still %s",
    async (still) => {
      const scenes = SCENE_NAMES.map((name) => fakeScene(name));
      const onFrame = vi.fn<(frame: EngineFrame) => void>();
      const engine = startEngine(canvas(), { still, onFail, onFrame });
      await loadPaintings();
      tick(5);
      const layout = layoutFor(1024, 768);
      const times = new Set<string>();

      const check = () => {
        scenes.forEach((scene) => scene.draw.mockClear());
        onFrame.mockClear();
        tick();
        expect(onFrame).toHaveBeenCalledTimes(1);
        const { clock, room } = onFrame.mock.calls[0][0];
        // The whole time, so "12:15" doesn't pass for "2:15".
        expect(clock.label.split(" ")[1]).toBe(clock.face);
        const drawnFrames: SceneFrame[] = scenes.flatMap((scene) =>
          scene.draw.mock.calls.map((call) => call[1]),
        );
        expect(drawnFrames.length).toBeGreaterThan(0);
        for (const frame of drawnFrames) {
          expect(frame.face).toBe(clock.face);
          expect(room).toEqual(roomCamera(layout, frame.q[1], still));
        }
        times.add(clock.label);
      };

      for (let s = 0; s <= 5; s += 0.125) {
        for (let q1 = 0; q1 <= 1; q1 += 0.05) {
          engine.snap(s, [1, q1, 0, 0, 0, 0]);
          check();
        }
      }
      // And on the way there, while the engine smooths the scroll.
      engine.snap(1, ZEROS);
      check();
      for (let q1 = 0; q1 <= 1; q1 += 0.05) {
        engine.go(1, [1, q1, 0, 0, 0, 0]);
        check();
      }

      for (const label of [
        "Friday 9:00 pm",
        "Friday 10:30 pm",
        "Saturday 12:00 am",
        "Saturday 2:15 am",
        "Sunday 6:00 am",
      ])
        expect(times).toContain(label);
      engine.stop();
    },
  );

  it("reads the shown height on resize, not on each frame", async () => {
    const element = canvas();
    let shown = 800;
    const clientHeight = vi.fn(() => shown);
    Object.defineProperty(element, "clientHeight", { get: clientHeight });
    const onFrame = vi.fn<(frame: EngineFrame) => void>();
    const engine = startEngine(element, { still: false, onFail, onFrame });
    await loadPaintings();
    tick(5);
    expect(clientHeight).toHaveBeenCalledTimes(1);
    expect(onFrame.mock.lastCall?.[0].view.shownHeight).toBe(800);

    shown = 850;
    window.dispatchEvent(new Event("resize"));
    tick(5);
    expect(clientHeight).toHaveBeenCalledTimes(2);
    expect(onFrame.mock.lastCall?.[0].view).toEqual({
      width: 1024,
      height: 768,
      shownWidth: 1024,
      shownHeight: 850,
    });
    engine.stop();
  });

  it("passes the page's font to scenes", () => {
    const scene = fakeScene("facade");
    document.body.style.fontFamily = "archivo_abc123, Arial";
    try {
      startEngine(canvas(), { still: false, onFail }).stop();
    } finally {
      document.body.style.fontFamily = "";
    }
    expect(scene.contexts[0].fontFamily).toBe("archivo_abc123, Arial");
  });

  it("passes a generic font when the page has none", () => {
    const scene = fakeScene("facade");
    vi.stubGlobal("getComputedStyle", () => ({ fontFamily: "" }));
    startEngine(canvas(), { still: false, onFail }).stop();
    expect(scene.contexts[0].fontFamily).toBe("sans-serif");
  });

  it("fades the lamps while moving", async () => {
    const scene = fakeScene("facade");
    const lamps = recordLamps(scene.draw);
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    tick();
    engine.hover(2);
    tick();
    expect(lamps.at(-1)?.[2]).toBeCloseTo(1 - Math.exp(-0.016 * 9), 6);
    expect(lamps.at(-1)?.[1]).toBe(0);
    engine.stop();
  });

  describe("still mode", () => {
    it("redraws once per hover, with the lamp at its target", async () => {
      const scene = fakeScene("facade");
      const lamps = recordLamps(scene.draw);
      const engine = startEngine(canvas(), { still: true, onFail });
      await loadPaintings();
      tick(5);
      expect(lamps).toEqual([[0, 0, 0, 0, 0]]);

      engine.hover(3);
      tick(5);
      expect(lamps).toHaveLength(2);
      expect(lamps[1]).toEqual([0, 0, 0, 1, 0]);

      engine.hover(-1);
      tick(5);
      expect(lamps).toHaveLength(3);
      expect(lamps[2]).toEqual([0, 0, 0, 0, 0]);
      engine.stop();
    });

    it("draws only when something changed, at time 40", async () => {
      const engine = startEngine(canvas(), { still: true, onFail });
      await loadPaintings();
      engine.snap(1.4, ZEROS);
      tick();
      expect(drawn()).toBe(2);
      expect(gl.uniform("T").at(-1)?.args[1]).toBe(40);
      expect(gl.uniform("flash").at(-1)?.args[1]).toBe(0);
      tick(10);
      expect(drawn()).toBe(2);

      engine.go(2.6, ZEROS);
      tick();
      expect(drawn()).toBe(4);
      // Rounded to slot 3: no transition, so one scene and the glass.
      expect(gl.uniform("k").at(-1)?.args[1]).toBe(0);
      expect(gl.uniform("dawn").at(-1)?.args[1]).toBe(0);
      tick(10);
      expect(drawn()).toBe(4);
      engine.stop();
    });

    it("doesn't move the pointer", async () => {
      const engine = startEngine(canvas(), { still: true, onFail });
      await loadPaintings();
      tick();
      window.dispatchEvent(
        new MouseEvent("pointermove", { clientX: 1024, clientY: 0 }),
      );
      engine.go(0, ZEROS);
      tick(5);
      expect(gl.uniform("M").at(-1)?.args.slice(1)).toEqual([0, 0]);
      engine.stop();
    });
  });

  it("smooths the pointer and wipes the glass only near the street", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(0, ZEROS);
    tick();
    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 1024, clientY: 768 }),
    );
    tick();
    const [x, y] = (gl.uniform("M").at(-1)?.args.slice(1) ?? []) as number[];
    expect(x).toBeCloseTo(1 - Math.exp(-0.016 * 3), 6);
    expect(y).toBeCloseTo(1 - Math.exp(-0.016 * 3), 6);
    expect(wipe2D.calls.filter((c) => c.startsWith("stroke"))).toHaveLength(0);

    engine.snap(2.3, ZEROS);
    window.dispatchEvent(
      new MouseEvent("pointermove", { clientX: 512, clientY: 384 }),
    );
    expect(wipe2D.calls.filter((c) => c.startsWith("stroke"))).toHaveLength(3);
    expect(wipe2D.calls).toContain("moveTo(128,80)");
    expect(wipe2D.calls).toContain("lineTo(128.01,80)");
    engine.stop();
  });

  it("wipes with a finger only near the street", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    for (const s of [0, 1.5, 2.5, 4]) {
      engine.snap(s, ZEROS);
      touch("touchstart", 512, 384);
      touch("touchmove", 512, 300);
    }
    expect(strokes()).toBe(0);

    engine.snap(2.3, ZEROS);
    touch("touchmove", 512, 384);
    expect(strokes()).toBe(3);
    expect(wipe2D.calls).toContain("moveTo(128,80)");
    expect(wipe2D.calls).toContain("lineTo(128.01,80)");
    // The next move of the same touch joins on.
    touch("touchmove", 512, 192);
    expect(strokes()).toBe(6);
    expect(wipe2D.calls.at(-3)).toBe("moveTo(128,80)");
    expect(wipe2D.calls.at(-2)).toBe("lineTo(128.01,40)");
    engine.stop();
  });

  it("starts a new stroke for each touch", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(2, ZEROS);
    touch("touchstart", 512, 384);
    touch("touchmove", 512, 384);
    touch("touchstart", 256, 192);
    touch("touchmove", 256, 192);
    expect(strokes()).toBe(6);
    expect(wipe2D.calls.at(-3)).toBe("moveTo(64,40)");
    expect(wipe2D.calls.at(-2)).toBe("lineTo(64.01,40)");
    engine.stop();
  });

  it("starts a new stroke when the mouse comes back to the street", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(2, ZEROS);
    movePointer("mouse", 512, 384);
    engine.snap(3, ZEROS);
    movePointer("mouse", 768, 576);
    engine.snap(2, ZEROS);
    movePointer("mouse", 256, 192);
    expect(wipe2D.calls.at(-3)).toBe("moveTo(64,40)");
    engine.stop();
  });

  it("moves the view with a finger's pointer, but doesn't wipe from it", async () => {
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(2, ZEROS);
    tick();
    movePointer("touch", 1024, 768);
    tick();
    const [x, y] = (gl.uniform("M").at(-1)?.args.slice(1) ?? []) as number[];
    expect(x).toBeCloseTo(1 - Math.exp(-0.016 * 3), 6);
    expect(y).toBeCloseTo(1 - Math.exp(-0.016 * 3), 6);
    expect(strokes()).toBe(0);

    movePointer("mouse", 512, 384);
    expect(strokes()).toBe(3);
    movePointer("pen", 512, 384);
    expect(strokes()).toBe(6);
    engine.stop();
  });

  it("places the wipe by the size the canvas is shown at", async () => {
    // Taller and narrower than the 1024x768 window.
    const element = canvas();
    Object.defineProperty(element, "clientWidth", { value: 512 });
    Object.defineProperty(element, "clientHeight", { value: 960 });
    const engine = startEngine(element, { still: false, onFail });
    await loadPaintings();
    engine.snap(2, ZEROS);
    touch("touchmove", 256, 480);
    expect(wipe2D.calls.at(-2)).toBe("lineTo(128.01,80)");
    touch("touchstart", 128, 240);
    movePointer("mouse", 128, 240);
    expect(wipe2D.calls.at(-2)).toBe("lineTo(64.01,40)");
    engine.stop();
  });

  it("never wipes in still mode", async () => {
    const engine = startEngine(canvas(), { still: true, onFail });
    await loadPaintings();
    engine.snap(2, ZEROS);
    tick();
    const before = drawn();
    movePointer("mouse", 512, 384);
    movePointer("mouse", 256, 192);
    touch("touchstart", 512, 384);
    touch("touchmove", 512, 300);
    tick(3);
    expect(strokes()).toBe(0);
    expect(drawn()).toBe(before);
    engine.stop();
  });

  it("binds a registered scene's textures in order and lets it set its own", async () => {
    const scene = fakeScene("facade");
    const room = fakeScene("room");
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    tick();
    expect(scene.draw).toHaveBeenCalledTimes(1);
    expect(room.draw).not.toHaveBeenCalled();
    expect(scene.draw.mock.calls[0][1]).toMatchObject({ slot: 0, s: 0 });
    expect(gl.uniform("t_city").at(-1)?.args[1]).toBe(0);
    expect(gl.uniform("t_sign").at(-1)?.args[1]).toBe(1);
    // Between two slots, both scenes draw.
    engine.snap(0.5, ZEROS);
    tick();
    expect(scene.draw).toHaveBeenCalledTimes(2);
    expect(room.draw).toHaveBeenCalledTimes(1);
    expect(room.draw.mock.calls[0][1]).toMatchObject({ slot: 1 });
    expect(drawn()).toBe(2 + 3);
    engine.stop();
    expect(scene.disposed).toHaveBeenCalledTimes(1);
    expect([...gl.created].filter((h) => !gl.deleted.has(h))).toEqual([]);
  });

  it("draws slots 0 and 5 with one facade", async () => {
    const facade = fakeScene("facade");
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    tick();
    engine.snap(5, ZEROS);
    tick();
    expect(facade.contexts).toHaveLength(1);
    expect(facade.draw.mock.calls.map((call) => call[1].slot)).toEqual([0, 5]);
    // The glass and five scenes, not six.
    tick(10);
    expect(gl.count("createProgram")).toBe(6);
    engine.stop();
    expect(facade.disposed).toHaveBeenCalledTimes(1);
  });

  it("shows the nearest scene alone while its neighbour still links", async () => {
    // The glass, the nearest scene, then the others: hold back the others.
    const programs: Handle[] = [];
    let holding = true;
    gl = fakeGL({
      compiling: (program) => {
        if (!programs.includes(program)) programs.push(program);
        return holding && programs.indexOf(program) > 1;
      },
    });
    webgl2 = gl;
    const facade = fakeScene("facade");
    const room = fakeScene("room");
    const engine = startEngine(canvas(), { still: false, onFail });
    await loadPaintings();
    engine.snap(0.6, ZEROS);
    tick();
    expect(room.draw).toHaveBeenCalledTimes(1);
    expect(facade.draw).not.toHaveBeenCalled();
    expect(drawn()).toBe(2);
    expect(gl.uniform("k").at(-1)?.args[1]).toBe(0);

    holding = false;
    tick();
    expect(room.draw).toHaveBeenCalledTimes(2);
    expect(facade.draw).toHaveBeenCalledTimes(1);
    expect(drawn()).toBe(2 + 3);
    expect(gl.uniform("k").at(-1)?.args[1]).toBeCloseTo(0.6, 6);
    engine.stop();
  });

  describe("sketch", () => {
    it("reaches the desk with the index and the current time", async () => {
      const room = fakeScene("room");
      const desk = fakeScene("desk");
      const engine = startEngine(canvas(), { still: false, onFail });
      await loadPaintings();
      engine.snap(4, ZEROS);
      tick(5);
      const time = desk.draw.mock.lastCall?.[1].time;
      expect(time).toBeGreaterThan(0);
      expect(desk.sketch).not.toHaveBeenCalled();

      engine.sketch(3);
      expect(desk.sketch.mock.calls).toEqual([[3, time]]);
      expect(room.sketch).not.toHaveBeenCalled();
      // The same clock the scene draws with next.
      tick();
      expect(desk.draw.mock.lastCall?.[1].time).toBeCloseTo(time + 0.016, 6);
      engine.stop();
    });

    it("draws one more frame in still mode", async () => {
      const desk = fakeScene("desk");
      const engine = startEngine(canvas(), { still: true, onFail });
      await loadPaintings();
      engine.snap(4, ZEROS);
      tick(5);
      expect(desk.draw).toHaveBeenCalledTimes(1);

      engine.sketch(2);
      tick(5);
      expect(desk.sketch.mock.calls).toEqual([[2, 40]]);
      expect(desk.draw).toHaveBeenCalledTimes(2);
      engine.stop();
    });

    it("is harmless when the desk has no sketch", async () => {
      fakeScene("desk", false);
      const engine = startEngine(canvas(), { still: false, onFail });
      await loadPaintings();
      engine.snap(4, ZEROS);
      expect(() => engine.sketch(1)).not.toThrow();
      const before = drawn();
      tick();
      expect(drawn()).toBeGreaterThan(before);
      engine.stop();
      expect(onFail).not.toHaveBeenCalled();
    });

    it("does nothing after stop", async () => {
      const desk = fakeScene("desk");
      const engine = startEngine(canvas(), { still: false, onFail });
      await loadPaintings();
      tick();
      engine.stop();
      const before = gl.calls.length;
      expect(() => engine.sketch(1)).not.toThrow();
      tick(3);
      expect(desk.sketch).not.toHaveBeenCalled();
      expect(gl.calls).toHaveLength(before);
    });
  });

  it("drops the resolution when frames are slow", async () => {
    const element = canvas();
    const engine = startEngine(element, { still: false, onFail });
    await loadPaintings();
    const width = element.width;
    tick(120, 40);
    expect(element.width).toBeLessThan(width);
    expect(element.width).toBe(Math.round(1024 * 0.82));
    engine.stop();
  });
});

/** Lines drawn on the wipe canvas so far: three for each move. */
const strokes = () => wipe2D.calls.filter((c) => c.startsWith("stroke")).length;

function movePointer(pointerType: string, clientX: number, clientY: number) {
  const event = new MouseEvent("pointermove", { clientX, clientY });
  window.dispatchEvent(Object.assign(event, { pointerType }));
}

/** A touch event with one finger down. jsdom can't build a Touch. */
function touch(type: string, clientX: number, clientY: number) {
  const touches = [{ clientX, clientY }];
  window.dispatchEvent(Object.assign(new Event(type), { touches }));
}

/** Registers a scene that sets a texture of its own when created. */
function fakeScene(name: SceneName, sketches = true) {
  const draw = vi.fn();
  const disposed = vi.fn();
  const sketch = vi.fn<(index: number, time: number) => void>();
  const contexts: SceneContext[] = [];
  hoisted.scenes[name] = {
    name,
    fragment: "scene",
    textures: ["city", "sign"],
    create(context: SceneContext) {
      contexts.push(context);
      context.setTexture("sign", document.createElement("canvas"), true);
      return { draw, dispose: disposed, ...(sketches && { sketch }) };
    },
  };
  return { draw, disposed, contexts, sketch };
}

/** Copies the lamps at each draw: the engine reuses one array. */
function recordLamps(draw: ReturnType<typeof fakeScene>["draw"]) {
  const lamps: number[][] = [];
  draw.mockImplementation((_uniforms, frame) => {
    lamps.push([...frame.lamp]);
  });
  return lamps;
}
