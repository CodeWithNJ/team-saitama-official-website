import type { PerScene } from "@/lib/story";

export type SceneName = "facade" | "room" | "street" | "call" | "desk";
/** Index into SLOTS, 0 to 5. Slot 5 is the facade at sunrise. */
export type Slot = 0 | 1 | 2 | 3 | 4 | 5;

export type Camera = { x: number; y: number; z: number };
export type Cell = readonly [number, number];

/** Where the desk scene looks. x, y and z are in pixels of the 1672x941 painting, y down; z is the height in view. */
export type RoomView = { cam: Camera; who: number; focus: number };

/** `i0`: everything that depends on the viewport. */
export type Layout = {
  /** Aspect, width / height. */
  a: number;
  /** True below aspect 0.85: phones use the tall window arrangement. */
  tall: boolean;
  /** Sign width. */
  sign: number;
  cells: readonly [Cell, Cell, Cell, Cell, Cell];
  night: Camera;
  dawn: Camera;
  into: Camera;
};

/** Viewport in CSS pixels, read on resize. */
export type StageView = {
  /** innerWidth: what the picture is drawn for. */
  width: number;
  /** innerHeight: what the picture is drawn for. */
  height: number;
  /** Width the canvas is shown at: innerWidth less a classic scrollbar. */
  shownWidth: number;
  /** Height the canvas is shown at (100lvh). */
  shownHeight: number;
};

/** What a scene gets each time it draws. */
export type SceneFrame = {
  slot: Slot;
  /** Shader time `T` in seconds. 40 in still mode. */
  time: number;
  /** Seconds since the first frame, not clamped (`ge`). */
  elapsed: number;
  still: boolean;
  /** Smoothed story. */
  s: number;
  q: PerScene<number>;
  layout: Layout;
  /** Hover glow per lit window, 0 to 1. */
  lamp: readonly number[];
  /** Time on the desk clock, "9:00": the `clock.face` sent with this frame. */
  face: string;
};

export type Uniforms = Readonly<Record<string, WebGLUniformLocation | null>>;

export type SceneContext = {
  gl: WebGL2RenderingContext;
  still: boolean;
  /** The page's font, from the computed style of `body`: `next/font` generates its name. */
  fontFamily: string;
  /** Upload a canvas or image the scene made itself, bound later as `t_<name>`. */
  setTexture(name: string, source: TexImageSource, mipmap: boolean): void;
  /** Ask for another frame in still mode. */
  invalidate(): void;
};

export type SceneInstance = {
  /** Sets this scene's own uniforms. The engine has already set T, R, M, flash and bound `textures`. */
  draw(uniforms: Uniforms, frame: SceneFrame): void;
  /**
   * Starts the sketch for a problem, 0 to 4, on a new page. Only the desk has
   * it. `time` is the shader time `T` now, the clock `SceneFrame.time` goes on
   * from.
   */
  sketch?(index: number, time: number): void;
  dispose(): void;
};

/** One file in src/engine/scenes, registered in SCENES. */
export type Scene = {
  name: SceneName;
  /** Full fragment source, starting with SHADER_HEADER. */
  fragment: string;
  /** Texture names bound in order to `t_<name>`. */
  textures: readonly string[];
  create(context: SceneContext): SceneInstance;
};

/** Sent before each drawn frame. */
export type EngineFrame = {
  s: number;
  layout: Layout;
  /** The night facade's camera for this frame, the one slot 0 is drawn with. */
  cam: Camera;
  /** The desk scene's view for this frame, the one slot 1 is drawn with. */
  room: RoomView;
  /** Story time: `label` for the header, `face` for the desk clock. */
  clock: { label: string; face: string };
  view: StageView;
  /** Smoothed pointer, -1 to 1. y points down. */
  pointer: readonly [number, number];
};

export type EngineOptions = {
  still: boolean;
  onFrame?: (frame: EngineFrame) => void;
  /** A shader failed to compile or link. The engine has stopped drawing. */
  onFail: (error: unknown) => void;
};

export type Engine = {
  /** Resolves when the first wave of paintings has loaded. */
  first: Promise<void>;
  go(s: number, q: PerScene<number>): void;
  snap(s: number, q: PerScene<number>): void;
  /** Lit window under the pointer or focus, -1 for none. */
  hover(index: number): void;
  /** Draws the sketch for a problem, 0 to 4, on a new page. */
  sketch(index: number): void;
  stop(): void;
};
