import type { Engine, EngineFrame } from "@/engine/types";

type Controls = Pick<Engine, "hover" | "sketch">;

let connected: Controls | null = null;
/** Kept, so an engine that restarts lights the same window. */
let hovered = -1;
/** Kept too, so an engine that restarts draws the chosen problem. */
let sketched = 0;
/** Whether the connected engine has published a frame. */
let live = false;
const listeners = new Set<(frame: EngineFrame) => void>();

/**
 * The link between the canvas and the page over it: frames out, hover and the
 * sketch to draw in. It stays outside React, so nothing re-renders per frame.
 */
export const stageLink = {
  /** Called by CanvasStage; null when the engine stops. */
  connect(engine: Controls | null): void {
    connected = engine;
    live = false;
    if (hovered !== -1) connected?.hover(hovered);
    connected?.sketch(sketched);
  },
  publish(frame: EngineFrame): void {
    live = connected !== null;
    listeners.forEach((listener) => listener(frame));
  },
  /** True from the first frame an engine publishes until it disconnects. */
  drawing(): boolean {
    return live;
  },
  subscribe(listener: (frame: EngineFrame) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  hover(index: number): void {
    hovered = index;
    connected?.hover(index);
  },
  /** Draws the sketch for a problem on a new page, again if it is the same one. */
  sketch(index: number): void {
    sketched = index;
    connected?.sketch(index);
  },
};
