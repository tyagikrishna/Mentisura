import React from "react";
import { motion, useReducedMotion } from "framer-motion";

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>\")";

const blobs = [
  {
    style: { top: "-10%", left: "-10%", width: "60vw", height: "60vw" },
    color: "rgba(94, 234, 212, 0.4)",
    animate: { scale: [1, 1.1, 1], x: [0, 150, -50, 0], y: [0, -100, 100, 0] },
    duration: 18,
  },
  {
    style: { bottom: "-20%", right: "-10%", width: "70vw", height: "70vw" },
    color: "rgba(167, 243, 208, 0.4)",
    animate: { scale: [1, 1.2, 1], x: [0, -100, 50, 0], y: [0, 150, -50, 0] },
    duration: 22,
  },
];

// Two soft blobs (was three, blur reduced) + inline noise: lighter on phones
// and no dependency on an external image host.
export default function AmbientBackground() {
  const reduce = useReducedMotion();
  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: -1,
        backgroundColor: "#F8FAFC",
        overflow: "hidden",
      }}
    >
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          animate={reduce ? undefined : b.animate}
          transition={{
            duration: b.duration,
            repeat: Infinity,
            ease: "linear",
          }}
          style={{
            position: "absolute",
            ...b.style,
            background: `radial-gradient(circle, ${b.color} 0%, rgba(255,255,255,0) 70%)`,
            filter: "blur(60px)",
            borderRadius: "50%",
            willChange: "transform",
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.12,
          backgroundImage: NOISE,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
