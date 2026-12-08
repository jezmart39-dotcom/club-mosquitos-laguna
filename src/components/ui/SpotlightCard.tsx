"use client";

import type { MouseEvent, ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface SpotlightCardProps {
  children: ReactNode;
  variant?: "emerald" | "gold";
  className?: string;
}

export function SpotlightCard({
  children,
  variant = "emerald",
  className,
}: SpotlightCardProps) {
  const mouseX = useMotionValue(-200);
  const mouseY = useMotionValue(-200);
  const rawOpacity = useMotionValue(0);
  const spotlightOpacity = useSpring(rawOpacity, {
    stiffness: 260,
    damping: 30,
  });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
    rawOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawOpacity.set(0);
  };

  const surfaceBackground = useMotionTemplate`radial-gradient(360px circle at ${mouseX}px ${mouseY}px, ${
    variant === "gold"
      ? "rgba(250, 204, 21, 0.18), rgba(74, 222, 128, 0.08) 45%, transparent 75%"
      : "rgba(74, 222, 128, 0.16), transparent 72%"
  })`;

  const borderBackground = useMotionTemplate`radial-gradient(240px circle at ${mouseX}px ${mouseY}px, ${
    variant === "gold"
      ? "rgba(250, 204, 21, 0.78), rgba(74, 222, 128, 0.35) 55%, transparent 80%"
      : "rgba(74, 222, 128, 0.72), transparent 78%"
  })`;

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn("relative rounded-2xl", className)}
    >
      {/* Clipped container keeps glow inside card edges without clipping external popups */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
      >
        <motion.div
          style={{ opacity: spotlightOpacity, background: surfaceBackground }}
          className="pointer-events-none absolute inset-0"
        />
        <motion.div
          style={{
            opacity: spotlightOpacity,
            background: borderBackground,
            padding: "1px",
            mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMask:
              "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            maskComposite: "exclude",
            WebkitMaskComposite: "xor",
          }}
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
        />
      </div>

      {children}
    </div>
  );
}
