"use client";

import { MotionConfig } from "motion/react";
import { useLayoutEffect, type ReactNode } from "react";

/**
 * Motion follows the visitor's reduced-motion setting, as the design does.
 *
 * It also re-adds the `js` class that the inline script in the root layout puts
 * on `<html>`: in development, Strict Mode's remount resets `<html>` to the
 * attributes React manages and drops it. In production this is a no-op.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.classList.add("js");
  }, []);

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
