"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type RevealHeadingProps = {
  lines: readonly string[];
  as?: "h2" | "h3" | "p";
  /** Seconds before the first line rises. */
  delay?: number;
  className?: string;
};

/**
 * A heading whose lines rise out of a mask when it comes into view, and drop
 * back when it leaves (like Motion's `whileInView` with `amount: 0.2`).
 *
 * The lines are plain server-rendered text. The movement is in CSS, under
 * `.js`, keyed on `data-in`: line `i` waits `delay + i * 90ms`. Under reduced
 * motion the CSS drops both the offset and the transition, so a delay passed
 * here never holds anything back.
 */
export function RevealHeading({
  lines,
  as: Tag = "h2",
  delay = 0,
  className,
}: RevealHeadingProps) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // No observer to say when it is in view: show it rather than keep it hidden.
    if (typeof IntersectionObserver === "undefined") {
      element.setAttribute("data-in", "");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) element.setAttribute("data-in", "");
        else element.removeAttribute("data-in");
      },
      { threshold: 0.2 },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={className}
      data-reveal=""
      style={{ "--delay": `${delay}s` } as CSSProperties}
    >
      {lines.map((line, index) => (
        <span className="mask" key={line}>
          <span style={{ "--i": index } as CSSProperties}>{line}</span>{" "}
        </span>
      ))}
    </Tag>
  );
}
