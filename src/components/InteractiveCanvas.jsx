import { useEffect, useRef } from "react";

/**
 * Full-viewport interactive HTML5 Canvas backdrop — sits ABOVE .theme-backdrop
 * (z-index: 1) and BELOW all UI content (z-index: 10) so constellations,
 * signal waves, neon rain, clockwork astrolabes, and click shockwaves are
 * always crisp and alive across the whole screen.
 */
export default function InteractiveCanvas({ themeId, motionEnabled = true }) {
  const canvasRef = useRef(null);
  const motionRef = useRef(motionEnabled);

  useEffect(() => {
    motionRef.current = motionEnabled;
  }, [motionEnabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: width * 0.5, y: height * 0.35, active: false };
    const ripples = [];
    const shootingStars = [];

    const onMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    const onClick = (e) => {
      ripples.push({ x: e.clientX, y: e.clientY, r: 6, alpha: 0.9 });
      ripples.push({ x: e.clientX, y: e.clientY, r: 2, alpha: 0.55 });
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick, { passive: true });

    const paletteMap = {
      genshin: { c1: "240,195,109", c2: "94,234,212", count: 85, linkDist: 165, mode: "constellation" },
      wuwa: { c1: "34,211,238", c2: "165,180,252", count: 82, linkDist: 170, mode: "radar" },
      nte: { c1: "251,113,133", c2: "34,211,238", count: 110, linkDist: 0, mode: "rain" },
      wwm: { c1: "226,177,110", c2: "225,75,59", count: 60, linkDist: 120, mode: "ink" },
      "silver-palace": { c1: "224,177,104", c2: "226,232,240", count: 62, linkDist: 130, mode: "clockwork" },
      ananta: { c1: "192,132,252", c2: "251,113,133", count: 78, linkDist: 145, mode: "constellation" },
      dna: { c1: "244,63,94", c2: "192,132,252", count: 74, linkDist: 125, mode: "embers" },
    };

    const cfg = paletteMap[themeId] || paletteMap.genshin;

    const particles = Array.from({ length: cfg.count }).map((_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * (cfg.mode === "rain" ? 1.8 : 0.55),
      vy:
        cfg.mode === "rain"
          ? 8 + Math.random() * 10
          : cfg.mode === "embers"
          ? -(0.5 + Math.random() * 1.3)
          : (Math.random() - 0.5) * 0.55,
      size:
        cfg.mode === "ink"
          ? 2 + Math.random() * 4
          : cfg.mode === "rain"
          ? 1.1 + Math.random() * 1.3
          : 1.5 + Math.random() * 2.4,
      len: 18 + Math.random() * 28,
      alpha: 0.35 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
      isAlt: i % 3 === 0,
    }));

    let rafId = null;
    let time = 0;

    const drawClockwork = (cx, cy, t) => {
      const base = Math.min(width, height);
      const rings = [
        { r: base * 0.24, speed: 0.09, dash: [24, 16], col: cfg.c1, a: 0.26 },
        { r: base * 0.36, speed: -0.055, dash: [6, 12], col: cfg.c2, a: 0.2 },
        { r: base * 0.48, speed: 0.035, dash: [2, 14], col: cfg.c1, a: 0.24 },
      ];
      rings.forEach((ring) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * ring.speed);
        ctx.setLineDash(ring.dash);
        ctx.strokeStyle = `rgba(${ring.col},${ring.a})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    };

    const drawRadar = (t) => {
      // Sweeping oscillating frequency waves
      ctx.save();
      for (let w = 0; w < 4; w++) {
        ctx.beginPath();
        const baseY = height * (0.2 + w * 0.2);
        const amp = 16 + w * 5;
        ctx.strokeStyle = `rgba(${w % 2 === 0 ? cfg.c1 : cfg.c2},0.16)`;
        ctx.lineWidth = 1.4;
        for (let x = 0; x <= width; x += 22) {
          const dist = pointer.active
            ? Math.exp(-Math.pow((x - pointer.x) / 170, 2)) * 34
            : 0;
          const y =
            baseY +
            Math.sin(x * 0.007 + t * (1.1 + w * 0.2) + w) * amp +
            Math.sin(x * 0.024 - t * 1.8) * dist * 0.45;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // Expanding sonar ring from center-right
      const sr = ((t * 90) % (Math.max(width, height) * 0.7));
      const sa = Math.max(0, 0.22 * (1 - sr / (Math.max(width, height) * 0.7)));
      ctx.strokeStyle = `rgba(${cfg.c1},${sa})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(width * 0.75, height * 0.35, sr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const frame = () => {
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      // Visible cursor light halo
      if (pointer.active) {
        const g = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          300
        );
        g.addColorStop(0, `rgba(${cfg.c1},0.2)`);
        g.addColorStop(0.45, `rgba(${cfg.c2},0.08)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      if (cfg.mode === "clockwork") {
        const px = pointer.active ? (pointer.x - width * 0.5) * 0.05 : 0;
        const py = pointer.active ? (pointer.y - height * 0.5) * 0.05 : 0;
        drawClockwork(width * 0.76 + px, height * 0.42 + py, time);
      }

      if (cfg.mode === "radar") {
        drawRadar(time);
      }

      // Shooting stars for Genshin
      if (cfg.mode === "constellation" && motionRef.current && Math.random() < 0.022) {
        shootingStars.push({
          x: Math.random() * width * 0.8 + width * 0.1,
          y: Math.random() * height * 0.35,
          vx: 7 + Math.random() * 6,
          vy: 3 + Math.random() * 3,
          life: 1,
        });
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const s = shootingStars[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.025;
        if (s.life <= 0) {
          shootingStars.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 11, s.y - s.vy * 11);
        grad.addColorStop(0, `rgba(${cfg.c1},${s.life * 0.9})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 11, s.y - s.vy * 11);
        ctx.stroke();
      }

      // Click shockwave ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 8.5;
        rp.alpha *= 0.94;
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${cfg.c1},${rp.alpha})`;
        ctx.lineWidth = 2;
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        if (rp.alpha < 0.02) ripples.splice(i, 1);
      }

      // Particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const col = p.isAlt ? cfg.c2 : cfg.c1;

        if (motionRef.current) {
          if (cfg.mode === "rain") {
            p.x -= 2.2;
            p.y += p.vy;
            if (pointer.active) {
              const dx = p.x - pointer.x;
              const dy = p.y - pointer.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 130 && dist > 1) p.x += (dx / dist) * 2.8;
            }
            if (p.y > height + 40 || p.x < -40) {
              p.x = Math.random() * (width + 240);
              p.y = -20 - Math.random() * 80;
            }
          } else {
            p.x += p.vx;
            p.y += p.vy;
            if (cfg.mode === "ink") p.x += Math.sin(time + p.phase) * 0.35;

            if (pointer.active) {
              const dx = pointer.x - p.x;
              const dy = pointer.y - p.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 200 && dist > 4) {
                const force = (1 - dist / 200) * 0.055;
                const dir = cfg.mode === "embers" ? -1 : 1;
                p.x += dx * force * dir;
                p.y += dy * force * dir;
              }
            }

            if (p.x < -20) p.x = width + 20;
            if (p.x > width + 20) p.x = -20;
            if (p.y < -20) p.y = height + 20;
            if (p.y > height + 20) p.y = -20;
          }
        }

        const twinkle = 0.6 + 0.4 * Math.sin(time * 2.6 + p.phase);

        if (cfg.mode === "rain") {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(${col},${p.alpha * 0.7})`;
          ctx.lineWidth = p.size;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 5, p.y + p.len);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.fillStyle = `rgba(${col},${p.alpha * twinkle})`;
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Dynamic lines + cursor web
      if (cfg.linkDist > 0) {
        const maxD = cfg.linkDist;
        for (let i = 0; i < particles.length; i++) {
          const a = particles[i];
          for (let j = i + 1; j < particles.length; j++) {
            const b = particles[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < maxD) {
              ctx.beginPath();
              ctx.strokeStyle = `rgba(${cfg.c1},${(1 - dist / maxD) * 0.24})`;
              ctx.lineWidth = 0.9;
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }

          if (pointer.active) {
            const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (pd < maxD + 55) {
              ctx.beginPath();
              ctx.strokeStyle = `rgba(${cfg.c2},${(1 - pd / (maxD + 55)) * 0.52})`;
              ctx.lineWidth = 1.1;
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    frame();

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
    };
  }, [themeId]);

  return (
    <canvas
      ref={canvasRef}
      className="interactive-bg-canvas"
      aria-hidden="true"
    />
  );
}
