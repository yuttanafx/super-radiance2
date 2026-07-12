"use client";

import { useEffect, useRef } from "react";

type Nebula = {
  x: number;
  y: number;
  r: number;
  hue: [number, number, number]; // rgb
  vx: number;
  vy: number;
  phase: number;
};

type Ray = {
  x: number;
  y: number;
  angle: number;
  speed: number;
  len: number;
  life: number;
  maxLife: number;
  hue: string;
};

type Star = {
  x: number;
  y: number;
  r: number;
  tw: number;
  twSpeed: number;
};

/**
 * Ambient galaxy backdrop: slow-drifting nebula blobs in a soft light-to-dark
 * gradient, a faint starfield, and occasional streaking "cosmic ray" pulses.
 * Pure canvas, no deps. Respects prefers-reduced-motion.
 */
export default function GalaxyBackground({ dayMode = false }: { dayMode?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dayModeRef = useRef(dayMode);
  dayModeRef.current = dayMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0,
      h = 0;

    const palette: [number, number, number][] = [
      [240, 168, 60], // amber
      [82, 211, 236], // cyan
      [138, 166, 255], // periwinkle
      [199, 146, 234], // violet
    ];

    let nebulas: Nebula[] = [];
    let stars: Star[] = [];
    let rays: Ray[] = [];

    function resize() {
      const canvasEl = canvasRef.current;
      if (!canvasEl) return;
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasEl.width = w * dpr;
      canvasEl.height = h * dpr;
      canvasEl.style.width = w + "px";
      canvasEl.style.height = h + "px";
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function seed() {
      nebulas = palette.map((hue, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.max(w, h) * (0.28 + Math.random() * 0.16),
        hue,
        vx: (Math.random() - 0.5) * 0.06,
        vy: (Math.random() - 0.5) * 0.06,
        phase: i * 1.7,
      }));
      stars = Array.from({ length: Math.round((w * h) / 9000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        tw: Math.random() * Math.PI * 2,
        twSpeed: 0.4 + Math.random() * 0.8,
      }));
      rays = [];
    }

    function spawnRay() {
      const fromLeft = Math.random() > 0.5;
      const hueIdx = Math.floor(Math.random() * palette.length);
      const [r, g, b] = palette[hueIdx];
      rays.push({
        x: fromLeft ? -50 : w + 50,
        y: Math.random() * h * 0.8,
        angle: fromLeft ? Math.PI / 7 : Math.PI - Math.PI / 7,
        speed: 6 + Math.random() * 5,
        len: 120 + Math.random() * 180,
        life: 0,
        maxLife: 70 + Math.random() * 40,
        hue: `${r},${g},${b}`,
      });
    }

    let t = 0;
    let rayTimer = 0;
    let raf = 0;

    function frame() {
      t += 1;
      const isDay = dayModeRef.current;

      // base wash - soft light-to-dark gradient drifting with time
      const g = ctx!.createLinearGradient(0, 0, w, h);
      if (isDay) {
        g.addColorStop(0, "#eef2f7");
        g.addColorStop(0.5, "#e4eaf2");
        g.addColorStop(1, "#dbe4f0");
      } else {
        g.addColorStop(0, "#0c1422");
        g.addColorStop(0.55, "#080d16");
        g.addColorStop(1, "#05080f");
      }
      ctx!.fillStyle = g;
      ctx!.fillRect(0, 0, w, h);

      // stars (night only)
      if (!isDay) {
        for (const s of stars) {
          const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.02 * s.twSpeed + s.tw));
          ctx!.globalAlpha = a;
          ctx!.fillStyle = "#ffffff";
          ctx!.beginPath();
          ctx!.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx!.fill();
        }
        ctx!.globalAlpha = 1;
      }

      // nebula blobs, soft radial gradients, additive blend for glow
      ctx!.globalCompositeOperation = "screen";
      for (const n of nebulas) {
        n.x += n.vx + Math.sin(t * 0.003 + n.phase) * 0.15;
        n.y += n.vy + Math.cos(t * 0.0026 + n.phase) * 0.15;
        if (n.x < -n.r) n.x = w + n.r;
        if (n.x > w + n.r) n.x = -n.r;
        if (n.y < -n.r) n.y = h + n.r;
        if (n.y > h + n.r) n.y = -n.r;

        const [r, gr, b] = n.hue;
        const op = isDay ? 0.10 : 0.16;
        const grad = ctx!.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
        grad.addColorStop(0, `rgba(${r},${gr},${b},${op})`);
        grad.addColorStop(0.6, `rgba(${r},${gr},${b},${op * 0.4})`);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx!.fillStyle = grad;
        ctx!.beginPath();
        ctx!.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalCompositeOperation = "source-over";

      // cosmic ray streaks (night only, skipped under reduced motion)
      if (!isDay && !reduceMotion) {
        rayTimer++;
        if (rayTimer > 55 + Math.random() * 70) {
          rayTimer = 0;
          if (rays.length < 5) spawnRay();
        }
        ctx!.globalCompositeOperation = "screen";
        rays.forEach((ray) => {
          ray.life++;
          ray.x += Math.cos(ray.angle) * ray.speed;
          ray.y += Math.sin(ray.angle) * ray.speed;
          const fade = 1 - ray.life / ray.maxLife;
          const alpha = Math.max(0, fade) * 0.8;
          const tailX = ray.x - Math.cos(ray.angle) * ray.len;
          const tailY = ray.y - Math.sin(ray.angle) * ray.len;
          const grad = ctx!.createLinearGradient(ray.x, ray.y, tailX, tailY);
          grad.addColorStop(0, `rgba(${ray.hue},${alpha})`);
          grad.addColorStop(1, `rgba(${ray.hue},0)`);
          ctx!.strokeStyle = grad;
          ctx!.lineWidth = 1.6;
          ctx!.beginPath();
          ctx!.moveTo(ray.x, ray.y);
          ctx!.lineTo(tailX, tailY);
          ctx!.stroke();
        });
        rays = rays.filter((r) => r.life < r.maxLife && r.x > -300 && r.x < w + 300);
        ctx!.globalCompositeOperation = "source-over";
      }

      raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);

    if (reduceMotion) {
      // draw a single static frame instead of animating
      frame();
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(frame);
    }

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
        display: "block",
      }}
    />
  );
}
