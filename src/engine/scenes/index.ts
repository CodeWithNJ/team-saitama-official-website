import { call } from "@/engine/scenes/call";
import { desk } from "@/engine/scenes/desk";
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

/** Every scene by name. A missing one is a type error. */
export const SCENES: Readonly<Record<SceneName, Scene>> = {
  facade,
  room,
  street,
  call,
  desk,
};
