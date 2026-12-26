"use client";

import { useEffect, useRef } from "react";

import { scrollToMember } from "@/components/scroll-to-member";
import { stageLink } from "@/components/stage-link";
import { members } from "@/content/team";
import { chairPoint } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";
import { CHAIR_STAGE } from "@/lib/motion";

/** Below this opacity a name can't be seen, so it must not be clickable. */
const FADED = 0.01;

/** Puts a name on the back of its drawn chair, or hides it. False when hidden. */
function place(
  { style }: HTMLButtonElement,
  index: number,
  frame: EngineFrame,
): boolean {
  if (frame.s > CHAIR_STAGE.min && frame.s < CHAIR_STAGE.max) {
    const { x, y, scaleX, scaleY, opacity } = chairPoint(index, frame);
    if (opacity >= FADED) {
      style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scaleX}, ${scaleY})`;
      style.opacity = String(opacity);
      style.visibility = "";
      return true;
    }
  }
  if (style.visibility !== "hidden") style.visibility = "hidden";
  return false;
}

/**
 * Each person's name on the back of their chair. The engine's frames are
 * written straight to `style`, so nothing re-renders. CSS shows the layer only
 * while the canvas is drawing. The names are for the pointer alone: the list
 * under the team's text does the same job for keyboards and screen readers.
 */
export function ChairNames() {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const pointed = useRef(-1);

  useEffect(
    () =>
      stageLink.subscribe((frame) => {
        buttons.current.forEach((button, index) => {
          if (!button || place(button, index, frame)) return;
          // A name that hides under a still pointer may never get a leave event.
          if (pointed.current === index) {
            pointed.current = -1;
            stageLink.hover(-1);
          }
        });
      }),
    [],
  );

  return (
    <div className="chairs">
      {members.map((member, index) => (
        <button
          key={member.id}
          ref={(button) => {
            buttons.current[index] = button;
          }}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onPointerEnter={() => {
            pointed.current = index;
            stageLink.hover(index);
          }}
          onPointerLeave={() => {
            pointed.current = -1;
            stageLink.hover(-1);
          }}
          onClick={() => scrollToMember(index)}
        >
          {member.shortName}
        </button>
      ))}
    </div>
  );
}
