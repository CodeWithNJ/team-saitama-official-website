import type { Engine, EngineFrame } from "@/engine/types";

let connected: Pick<Engine, "hover"> | null = null;
/** Kept, so an engine that restarts lights the same window. */
let hovered = -1;
/** Whether the connected engine has published a frame. */
let live = false;
const listeners = new Set<(frame: EngineFrame) => void>();

/**
 * The link between the canvas and the buttons laid over it: frames out, hover
 * in. It stays outside React, so nothing re-renders per frame.
 */
export const stageLink = {
  /** Called by CanvasStage; null when the engine stops. */
  connect(engine: Pick<Engine, "hover"> | null): void {
    connected = engine;
    live = false;
    if (hovered !== -1) connected?.hover(hovered);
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
};
