"use client";

import { useEffect, useRef } from "react";

import { scrollToMember } from "@/components/scroll-to-member";
import { stageLink } from "@/components/stage-link";
import { members } from "@/content/team";
import { windowRect } from "@/engine/layout";
import type { EngineFrame } from "@/engine/types";
import { LIT_STAGE } from "@/lib/motion";

/** Lays a button over its drawn window, or hides it so it can't take focus. */
function place(button: HTMLButtonElement, index: number, frame: EngineFrame) {
  const { style } = button;
  if (frame.s < LIT_STAGE) {
    const { shownWidth, shownHeight } = frame.view;
    const { x, y, width, height } = windowRect(
      frame.layout.cells[index],
      frame,
    );
    if (x < shownWidth && x + width > 0 && y < shownHeight && y + height > 0) {
      style.width = `${width}px`;
      style.height = `${height}px`;
      style.transform = `translate(${x}px, ${y}px)`;
      style.visibility = "";
      return;
    }
  }
  if (style.visibility !== "hidden") style.visibility = "hidden";
}

/**
 * A button over each lit window of the building. The engine's frames are
 * written straight to `style`, so nothing re-renders. CSS shows the layer only
 * while the canvas is drawing.
 */
export function LitWindows() {
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(
    () =>
      stageLink.subscribe((frame) => {
        buttons.current.forEach((button, index) => {
          if (button) place(button, index, frame);
        });
      }),
    [],
  );

  return (
    <div className="lit">
      {members.map((member, index) => (
        <button
          key={member.id}
          ref={(button) => {
            buttons.current[index] = button;
          }}
          type="button"
          aria-label={`Meet ${member.name}`}
          onPointerEnter={() => stageLink.hover(index)}
          onPointerLeave={() => stageLink.hover(-1)}
          onFocus={() => stageLink.hover(index)}
          onBlur={() => stageLink.hover(-1)}
          onClick={() => scrollToMember(index)}
        >
          <span>{member.shortName}</span>
        </button>
      ))}
    </div>
  );
}
