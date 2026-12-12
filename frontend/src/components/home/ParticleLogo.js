// src/components/home/ParticleLogo.js
// The "ON DEK SOLUTIONS" wordmark drawn as small dots. Moving the pointer through it pushes
// the dots aside like a wake in water; they spring back into place. Dot positions and colors
// are sampled from the real logo file (public/logo.svg), so swapping that file for final
// artwork updates this too. Respects reduced motion (static dots, no animation).
// Optional props (used by the QR landing page, /hi):
//   burst   set true to send every dot flying outward (an exit moment)
//   onPlay  called once, the first time the pointer or a finger moves through the dots
import React, { useEffect, useRef } from 'react';
import './ParticleLogo.css';

const SRC = '/logo.svg';
// Same colors as logo.svg / logo-dark.svg: navy parts turn light in the dark theme.
const PALETTE = {
  light: { navy: '#12294B', blue: '#0D72B9' },
  dark: { navy: '#F4F7FB', blue: '#2F8FD8' }
};
const SPRING = 0.05; // pull back home
const DAMP = 0.86; // friction (lower = settles faster)
const PUSH = 5; // how hard the pointer pushes dots away
const WAKE = 0.22; // how much dots follow the pointer's motion

// Find the wordmark: skip the monogram on the left (the first block of columns with ink,
// up to the first empty gap) and return the bounds of everything after it.
function wordmarkBounds(data, w, h) {
  const colHasInk = new Array(w).fill(false);
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      if (data[(y * w + x) * 4 + 3] > 128) { colHasInk[x] = true; break; }
    }
  }
  let x = 0;
  while (x < w && !colHasInk[x]) x++; // leading space
  while (x < w && colHasInk[x]) x++; // monogram
  let gap = 0;
  while (x < w && !colHasInk[x]) { x++; gap++; }
  // No clear gap (a logo without a separate monogram): use the whole image.
  const left = gap > w * 0.02 && x < w ? x : 0;
  let right = w - 1;
  while (right > left && !colHasInk[right]) right--;
  let top = h; let bottom = 0;
  for (let y = 0; y < h; y++) {
    for (let xx = left; xx <= right; xx++) {
      if (data[(y * w + xx) * 4 + 3] > 128) { if (y < top) top = y; bottom = y; break; }
    }
  }
  return { left, right, top, bottom };
}

const ParticleLogo = ({ burst = false, onPlay }) => {
  const canvasRef = useRef(null);
  const playRef = useRef(onPlay);
  const burstRef = useRef(null); // set by the effect below: starts the burst

  useEffect(() => {
    playRef.current = onPlay;
  }, [onPlay]);

  useEffect(() => {
    if (burst && burstRef.current) burstRef.current();
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reduce = reduceQuery.matches;
    let particles = [];
    let W = 0;
    let H = 0;
    let radius = 1.4;
    let reach = 80;
    let raf = 0;
    let onScreen = true;
    let built = false;
    let colors = PALETTE.light;
    let sample = null; // { data, w, h, bounds }
    let bursting = false;
    let played = false;
    const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };

    const readTheme = () => {
      colors = document.documentElement.getAttribute('data-theme') === 'dark' ? PALETTE.dark : PALETTE.light;
    };

    function build() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !sample) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const gap = W < 420 ? 3 : 3.5; // spacing between dots, in CSS pixels
      radius = gap * 0.38;
      reach = Math.max(56, Math.min(110, W * 0.17));
      const { data, w, bounds } = sample;
      const bw = bounds.right - bounds.left + 1;
      const bh = bounds.bottom - bounds.top + 1;
      const s = Math.min((W * 0.9) / bw, (H * 0.8) / bh);
      const ox = (W - bw * s) / 2;
      const oy = (H - bh * s) / 2;

      const next = [];
      for (let gy = oy; gy < oy + bh * s; gy += gap) {
        for (let gx = ox; gx < ox + bw * s; gx += gap) {
          const sx = Math.floor(bounds.left + (gx - ox) / s);
          const sy = Math.floor(bounds.top + (gy - oy) / s);
          const i = (sy * w + sx) * 4;
          if (data[i + 3] <= 128) continue;
          const blue = data[i + 2] > data[i] + 60; // the chevrons
          // First build scatters the dots so they gather into the logo; later builds
          // (resize) start where they are.
          const scatter = !built && !reduce;
          next.push({
            hx: gx,
            hy: gy,
            x: scatter ? Math.random() * W : gx,
            y: scatter ? Math.random() * H : gy,
            vx: 0,
            vy: 0,
            blue,
            phase: Math.random() * Math.PI * 2
          });
        }
      }
      particles = next;
      built = true;
      draw();
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      ['navy', 'blue'].forEach((key) => {
        ctx.fillStyle = colors[key];
        ctx.beginPath();
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          if (p.blue !== (key === 'blue')) continue;
          ctx.moveTo(p.x + radius, p.y);
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
      });
    }

    function step(now) {
      raf = 0;
      const t = now / 1000;
      const r2 = reach * reach;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (bursting) {
          // Fly outward with a little drag; no spring back.
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          continue;
        }
        // A gentle shimmer so the logo feels alive even when nobody touches it.
        const wobble = Math.sin(t * 1.4 + p.hx * 0.035 + p.phase * 0.25) * 0.7;
        let ax = (p.hx - p.x) * SPRING;
        let ay = (p.hy + wobble - p.y) * SPRING;
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < r2) {
            const d = Math.sqrt(d2) || 1;
            const f = 1 - d / reach;
            const f2 = f * f;
            ax += (dx / d) * f2 * PUSH + pointer.vx * f2 * WAKE;
            ay += (dy / d) * f2 * PUSH + pointer.vy * f2 * WAKE;
          }
        }
        p.vx = (p.vx + ax) * DAMP;
        p.vy = (p.vy + ay) * DAMP;
        p.x += p.vx;
        p.y += p.vy;
      }
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;
      draw();
      schedule();
    }

    function schedule() {
      if (!raf && !reduce && onScreen && !document.hidden && particles.length) raf = requestAnimationFrame(step);
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    // Pointer: tracked on the window so the wake starts just before the cursor reaches the dots.
    function onMove(e) {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const inside = x > -reach && y > -reach && x < rect.width + reach && y < rect.height + reach;
      if (inside && pointer.active) {
        pointer.vx = pointer.vx * 0.5 + (x - pointer.x) * 0.5;
        pointer.vy = pointer.vy * 0.5 + (y - pointer.y) * 0.5;
      }
      pointer.x = x;
      pointer.y = y;
      pointer.active = inside;
      if (!played && x > 0 && y > 0 && x < rect.width && y < rect.height) {
        played = true;
        if (playRef.current) playRef.current();
      }
    }
    function onLeave() {
      pointer.active = false;
    }
    // A finger lifting off the screen leaves no hovering pointer behind.
    function onUp(e) {
      if (e.pointerType !== 'mouse') pointer.active = false;
    }

    burstRef.current = () => {
      if (bursting || reduce) return;
      bursting = true;
      pointer.active = false;
      particles.forEach((p) => {
        const dx = p.x - W / 2;
        const dy = p.y - H / 2;
        const d = Math.sqrt(dx * dx + dy * dy) || 1;
        const speed = 6 + Math.random() * 16;
        p.vx = (dx / d) * speed + (Math.random() - 0.5) * 6;
        p.vy = (dy / d) * speed + (Math.random() - 0.5) * 6;
      });
      schedule();
    };

    const img = new Image();
    img.onload = () => {
      // Draw the logo large offscreen once; dots are sampled from it at any size.
      const w = 1600;
      const h = Math.round((w * (img.naturalHeight || 63)) / (img.naturalWidth || 276));
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const octx = off.getContext('2d');
      octx.drawImage(img, 0, 0, w, h);
      const { data } = octx.getImageData(0, 0, w, h);
      sample = { data, w, h, bounds: wordmarkBounds(data, w, h) };
      build();
      schedule();
    };
    img.src = SRC;

    readTheme();
    const themeWatch = new MutationObserver(() => { readTheme(); draw(); });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const resizeWatch = new ResizeObserver(() => { if (sample) build(); });
    resizeWatch.observe(canvas);
    const viewWatch = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule(); else stop();
    });
    viewWatch.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : schedule());
    const onReduce = () => {
      reduce = reduceQuery.matches;
      if (reduce) {
        stop();
        particles.forEach((p) => { p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0; });
        draw();
      } else schedule();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    reduceQuery.addEventListener('change', onReduce);

    return () => {
      stop();
      img.onload = null;
      themeWatch.disconnect();
      resizeWatch.disconnect();
      viewWatch.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      burstRef.current = null;
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      reduceQuery.removeEventListener('change', onReduce);
    };
  }, []);

  return (
    <div className="particle-logo">
      <canvas ref={canvasRef} role="img" aria-label="On Dek Solutions" />
    </div>
  );
};

export default ParticleLogo;
