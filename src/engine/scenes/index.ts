import { call } from "@/engine/scenes/call";
import { facade } from "@/engine/scenes/facade";
import { room } from "@/engine/scenes/room";
import { street } from "@/engine/scenes/street";
import type { Scene, SceneName } from "@/engine/types";

/** The scene drawn in each slot. Slot 5 is the facade again, at sunrise. */
export const SLOTS: readonly [
  SceneName,
  SceneName,
  SceneName,
  SceneName,
  SceneName,
  SceneName,
] = ["facade", "room", "street", "call", "desk", "facade"];

/**
 * The registered scenes. A slot whose scene isn't here draws the night
 * placeholder. Specs 004 to 008 each add one entry.
 */
export const SCENES: Readonly<Partial<Record<SceneName, Scene>>> = {
  facade,
  room,
  street,
  call,
};
