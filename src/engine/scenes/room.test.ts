import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { layoutFor, roomCamera } from "@/engine/layout";
import { SCENES } from "@/engine/scenes";
import { room } from "@/engine/scenes/room";
import { CRISP, SHADER_HEADER } from "@/engine/shaders/common";
import type { SceneFrame, Uniforms } from "@/engine/types";

const FAMILY = 'archivo, "archivo Fallback", Arial, sans-serif';
const UNIFORMS = ["cam", "who", "focus", "side", "lamp"];
const uniforms: Uniforms = Object.fromEntries(
  UNIFORMS.map((name) => [name, { name } as WebGLUniformLocation]),
);
const WIDE = layoutFor(1440, 900);
const TALL = layoutFor(390, 844);
/** Progress of the team scene where person `index` is at rest. */
const personAt = (index: number) => (index + 1.3) / 5.999;

let fillText: ReturnType<typeof vi.fn>;
let load: ReturnType<typeof vi.fn>;
/** Settles the font request made by the scene. */
let font: { resolve: () => void; reject: (error: Error) => void };

/** Creates the scene with a context that records uniforms and uploads. */
function setup(still = false) {
  let values: Record<string, unknown> = {};
  const record = (location: { name: string }, ...args: unknown[]) => {
    values[location.name] = args.map((value) =>
      value instanceof Float32Array ? Array.from(value) : value,
    );
  };
  const gl = {
    uniform1f: record,
    uniform3f: record,
    uniform1fv: record,
  } as unknown as WebGL2RenderingContext;
  /** Each upload, with the last text drawn and the number of draws by then. */
  const uploads: {
    name: string;
    mipmap: boolean;
    text: unknown;
    drawn: number;
  }[] = [];
  const invalidate = vi.fn();
  const instance = room.create({
    gl,
    still,
    fontFamily: FAMILY,
    setTexture: (name, _source, mipmap) =>
      uploads.push({
        name,
        mipmap,
        text: fillText.mock.lastCall?.[0],
        drawn: fillText.mock.calls.length,
      }),
    invalidate,
  });
  const draw = (q1 = 0, frame: Partial<SceneFrame> = {}) => {
    values = {};
    instance.draw(uniforms, {
      slot: 1,
      time: 0,
      elapsed: 0,
      still,
      s: 1,
      q: [1, q1, 0, 0, 0, 0],
      layout: WIDE,
      lamp: [0, 0, 0, 0, 0],
      face: "9:00",
      ...frame,
    });
    return values as Record<string, unknown[]>;
  };
  return { instance, draw, uploads, invalidate };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  fillText = vi.fn();
  const context = { fillRect: vi.fn(), fillText };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => context) as unknown as HTMLCanvasElement["getContext"],
  );
  load = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        font = { resolve, reject };
      }),
  );
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "fonts");
});

describe("room", () => {
  it("is registered with the shared header, crisp, and its textures in order", () => {
    expect(SCENES.room).toBe(room);
    expect(room.name).toBe("room");
    expect(room.fragment.startsWith(SHADER_HEADER + CRISP)).toBe(true);
    expect(room.textures).toEqual(["city", "room", "train", "face"]);
    for (const name of [...UNIFORMS, ...room.textures.map((t) => `t_${t}`)])
      expect(room.fragment).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`));
  });

  it.each([
    ["wide", WIDE, 1],
    ["tall", TALL, 0],
  ] as const)("sets every uniform in the %s layout", (_, layout, side) => {
    // Between the first person and the second, where nothing is at rest.
    const q1 = 1.8 / 5.999;
    const values = setup().draw(q1, { layout, lamp: [0, 1, 0.5, 0, 0.25] });
    const { cam, who, focus } = roomCamera(layout, q1, false);
    expect(who).toBeGreaterThan(0);
    expect(who).toBeLessThan(1);
    expect(values).toEqual({
      cam: [cam.x, cam.y, cam.z],
      who: [who],
      focus: [focus],
      side: [side],
      lamp: [[0, 1, 0.5, 0, 0.25]],
    });
  });

  it("passes the opening view's focus of 0", () => {
    const values = setup().draw(0);
    expect(values.who).toEqual([0]);
    expect(values.focus).toEqual([0]);
    expect(values.side).toEqual([1]);
  });

  it("cuts between people in still mode", () => {
    const q1 = 1.8 / 5.999;
    const values = setup(true).draw(q1);
    const { cam } = roomCamera(WIDE, q1, true);
    expect(values.who).toEqual([1]);
    expect(values.cam).toEqual([cam.x, cam.y, cam.z]);
    expect(setup(false).draw(q1).cam).not.toEqual(values.cam);
  });

  it.each([
    [0, 1],
    [1, 1],
    [2, -1],
    [3, -1],
    [4, -1],
  ])("puts person %i's words on side %i, or below when tall", (who, side) => {
    const { draw } = setup();
    const wide = draw(personAt(who));
    expect(wide.who).toEqual([who]);
    expect(wide.side).toEqual([side]);
    expect(draw(personAt(who), { layout: TALL }).side).toEqual([0]);
  });
});

describe("the desk clock", () => {
  it("uploads 9:00 at once", () => {
    const { uploads } = setup();
    expect(uploads).toEqual([
      { name: "face", mipmap: true, text: "9:00", drawn: 1 },
    ]);
  });

  it("uploads once per change of time", () => {
    const { draw, uploads } = setup();
    draw(0, { face: "9:00" });
    expect(uploads).toHaveLength(1);
    draw(0, { face: "10:30" });
    draw(0.1, { face: "10:30" });
    draw(0.2, { face: "11:15" });
    draw(0.2, { face: "11:15" });
    expect(uploads.slice(1)).toEqual([
      { name: "face", mipmap: true, text: "10:30", drawn: 2 },
      { name: "face", mipmap: true, text: "11:15", drawn: 3 },
    ]);
  });

  it("waits for the page's font alone, not its local stand-in", () => {
    setup();
    expect(load.mock.calls).toEqual([["600 92px archivo", "0123456789:"]]);
  });

  it.each(["resolve", "reject"] as const)(
    "draws the current time again when the font request settles (%s)",
    async (how) => {
      const { draw, uploads, invalidate } = setup();
      draw(0, { face: "10:30" });
      await settle();
      expect(uploads).toHaveLength(2);
      expect(invalidate).not.toHaveBeenCalled();
      font[how](new Error("network"));
      await settle();
      expect(uploads.slice(2)).toEqual([
        { name: "face", mipmap: true, text: "10:30", drawn: 3 },
      ]);
      expect(invalidate).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["resolve", "reject"] as const)(
    "does nothing after dispose when the font request settles (%s)",
    async (how) => {
      const { instance, uploads, invalidate } = setup();
      instance.dispose();
      font[how](new Error("late"));
      await settle();
      expect(uploads).toHaveLength(1);
      expect(fillText).toHaveBeenCalledTimes(1);
      expect(invalidate).not.toHaveBeenCalled();
    },
  );
});
