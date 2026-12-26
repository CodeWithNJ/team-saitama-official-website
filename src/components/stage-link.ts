import type { Engine, EngineFrame } from "@/engine/types";

let connected: Pick<Engine, "hover"> | null = null;
const listeners = new Set<(frame: EngineFrame) => void>();

/**
 * The link between the canvas and the buttons laid over it: frames out, hover
 * in. It stays outside React, so nothing re-renders per frame.
 */
export const stageLink = {
  /** Called by CanvasStage; null when the engine stops. */
  connect(engine: Pick<Engine, "hover"> | null): void {
    connected = engine;
  },
  publish(frame: EngineFrame): void {
    listeners.forEach((listener) => listener(frame));
  },
  subscribe(listener: (frame: EngineFrame) => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  hover(index: number): void {
    connected?.hover(index);
  },
};
