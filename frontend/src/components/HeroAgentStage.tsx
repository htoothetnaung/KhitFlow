"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";

interface FlockGlyph {
  id: number;
  x: number;
  y: number;
  scale: number;
  rot: number;
  dx: number;
  dy: number;
  dur: number;
  delay: number;
  startY: number;
  stream: boolean;
  tone: "ink" | "jade";
}

// Flock positioned across the left 0–46% converging precisely onto fingertip (~48.5%, 48.5%)
const FLOCK: FlockGlyph[] = [
  { id: 1, x: 10, y: 20, scale: 0.9, rot: 18, dx: 14, dy: 8, dur: 4.9, delay: -0.4, startY: -10, stream: false, tone: "ink" },
  { id: 2, x: 16, y: 44, scale: 0.85, rot: 4, dx: 18, dy: 4, dur: 5.0, delay: -1.3, startY: 5, stream: true, tone: "ink" },
  { id: 3, x: 8, y: 69, scale: 0.92, rot: -16, dx: 16, dy: -9, dur: 4.5, delay: -0.7, startY: 12, stream: false, tone: "ink" },
  { id: 4, x: 22, y: 28, scale: 0.86, rot: 15, dx: 12, dy: 6, dur: 5.4, delay: -2.1, startY: -8, stream: true, tone: "jade" },
  { id: 5, x: 21, y: 60, scale: 0.8, rot: -10, dx: 15, dy: -6, dur: 4.2, delay: -1.6, startY: 8, stream: false, tone: "ink" },
  { id: 6, x: 14, y: 80, scale: 0.84, rot: -20, dx: 12, dy: -10, dur: 5.2, delay: -0.5, startY: 10, stream: true, tone: "ink" },
  { id: 7, x: 29, y: 39, scale: 0.9, rot: 8, dx: 14, dy: 5, dur: 4.6, delay: -2.6, startY: -4, stream: true, tone: "ink" },
  { id: 8, x: 32, y: 50, scale: 0.88, rot: 0, dx: 16, dy: -2, dur: 3.9, delay: -1.1, startY: 2, stream: true, tone: "jade" },
  { id: 9, x: 27, y: 67, scale: 0.82, rot: -12, dx: 13, dy: -6, dur: 4.7, delay: -0.9, startY: 9, stream: false, tone: "ink" },
  { id: 10, x: 35, y: 33, scale: 0.82, rot: 14, dx: 10, dy: 7, dur: 5.3, delay: -1.9, startY: -8, stream: true, tone: "ink" },
  { id: 11, x: 38, y: 47, scale: 0.95, rot: 2, dx: 12, dy: -2, dur: 4.1, delay: -0.3, startY: -2, stream: true, tone: "ink" },
  { id: 12, x: 36, y: 60, scale: 0.84, rot: -8, dx: 11, dy: -5, dur: 4.8, delay: -2.3, startY: 6, stream: true, tone: "ink" },
  { id: 13, x: 41, y: 41, scale: 0.8, rot: 10, dx: 9, dy: 5, dur: 4.3, delay: -1.5, startY: -5, stream: false, tone: "jade" },
  { id: 14, x: 42.5, y: 52, scale: 0.88, rot: -3, dx: 8, dy: -3, dur: 3.6, delay: -0.8, startY: 2, stream: true, tone: "ink" },
  { id: 15, x: 44.5, y: 46, scale: 0.78, rot: 4, dx: 6, dy: 2, dur: 4.4, delay: -2.2, startY: -3, stream: true, tone: "ink" },
  { id: 16, x: 26, y: 17, scale: 0.76, rot: 20, dx: 11, dy: 8, dur: 5.5, delay: -1.0, startY: -10, stream: false, tone: "ink" },
  { id: 17, x: 39, y: 71, scale: 0.74, rot: -15, dx: 10, dy: -8, dur: 5.1, delay: -2.8, startY: 11, stream: false, tone: "ink" },
  { id: 18, x: 14, y: 31, scale: 0.76, rot: 10, dx: 13, dy: 6, dur: 4.7, delay: -0.2, startY: -4, stream: true, tone: "ink" },
];

export function HeroAgentStage() {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  const handleMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 12, y: ny * 7 });
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="hero-enter-delay relative mx-auto aspect-[16/7.2] w-full max-w-6xl overflow-hidden bg-white sm:aspect-[16/6.2] lg:aspect-[16/5.4]"
      aria-hidden="true"
    >
      {/* Subtle animated flow lines converging toward fingertip (48.5%, 48.5%) */}
      <svg
        viewBox="0 0 1000 400"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
        preserveAspectRatio="none"
      >
        <path d="M40 84 C 210 120, 360 165, 485 194" fill="none" stroke="#e7e5e4" strokeWidth="1" className="dash-flow" />
        <path d="M25 205 C 200 198, 350 196, 485 194" fill="none" stroke="#99f6e4" strokeWidth="1.2" className="dash-flow" />
        <path d="M60 326 C 230 270, 370 220, 485 196" fill="none" stroke="#e7e5e4" strokeWidth="1" className="dash-flow" />
      </svg>

      {/* Bespoke monochrome stipple hand on pure white (full-frame locked aspect ratio) */}
      <div
        className="hand-float pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ transform: `translate3d(${-parallax.x * 0.35}px, ${-parallax.y * 0.35}px, 0)` }}
      >
        <img
          src="/hero-hand.jpg"
          alt=""
          className="h-full w-full object-cover object-center mix-blend-multiply select-none"
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent sm:w-28" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
      </div>

      {/* Animated flock of directional agent-cursor glyphs (clipped before fingertip on all widths) */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-[46.5%] overflow-hidden transition-transform duration-500 ease-out"
        style={{ transform: `translate3d(${parallax.x * 0.6}px, ${parallax.y * 0.6}px, 0)` }}
      >
        {FLOCK.map((g) => {
          // Rescale x from 0–46% global space to 0–96% inside the clipped left container
          const localX = Math.min(94, (g.x / 46.5) * 100);
          const style = {
            left: `${localX}%`,
            top: `${g.y}%`,
            "--rot": `${g.rot}deg`,
            "--dx": `${g.dx}px`,
            "--dy": `${g.dy}px`,
            "--dur": `${g.dur}s`,
            "--delay": `${g.delay}s`,
            "--start-y": `${g.startY}px`,
          } as CSSProperties;
          return (
            <span
              key={g.id}
              style={style}
              className={`absolute -translate-x-1/2 -translate-y-1/2 ${g.stream ? "swarm-stream" : ""}`}
            >
              <svg
                width={20 * g.scale}
                height={20 * g.scale}
                viewBox="0 0 24 24"
                fill="none"
                className="swarm-glyph w-3.5 h-3.5 sm:w-5 sm:h-5"
              >
                <path
                  d="M4 12L20 5L14 19L11.5 13L4 12Z"
                  fill={g.tone === "jade" ? "#0f766e" : "#ffffff"}
                  stroke={g.tone === "jade" ? "#0f766e" : "#141413"}
                  strokeWidth="1.65"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          );
        })}
      </div>

      {/* Quiet pulsing spark at the exact fingertip convergence point */}
      <span className="signal-pulse pointer-events-none absolute left-[48.5%] top-[48.5%] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent-jade)]/80 ring-8 ring-[var(--accent-jade)]/10 sm:h-2.5 sm:w-2.5" />
    </div>
  );
}
