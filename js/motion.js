/* =========================================================
   宿配 Roomie — Lightweight Native Motion Engine
   - Thinking Orb (pure Canvas 3D rotating particle sphere)
   - Distortion Waves trigger for Match Celebration Modal
   - Gooey spring-sliding tab capsules (.sidebar-tabs / .auth-tabs)
   - Magnetic swipe-card → action-dock coupling
   - Progressive image blur-to-crisp reveal
   ========================================================= */
(function (global) {
  'use strict';

  const prefersReduced = () =>
    Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 1. Thinking Orb — 3D Dotted Particle Sphere on Canvas */
  let orbRaf = null;
  let orbStatusTimer = null;

  function stopOrb() {
    if (orbRaf) { cancelAnimationFrame(orbRaf); orbRaf = null; }
    if (orbStatusTimer) { clearInterval(orbStatusTimer); orbStatusTimer = null; }
  }

  function renderOrb(canvas) {
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    const size = 132;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    // Fibonacci sphere points
    const count = 130;
    const pts = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i += 1) {
      const y = 1 - (i / (count - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = golden * i;
      pts.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r, phase: i * 0.27 });
    }

    const cx = size / 2;
    const cy = size / 2;
    const baseR = 46;
    const start = performance.now();

    function frame(now) {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, size, size);

      const rotY = t * 1.15;
      const rotX = Math.sin(t * 0.7) * 0.35;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      const projected = [];
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const wobble = 1 + Math.sin(t * 2.8 + p.phase) * 0.065;
        const x0 = p.x * wobble;
        const y0 = p.y * wobble;
        const z0 = p.z * wobble;

        const x1 = x0 * cosY - z0 * sinY;
        const z1 = x0 * sinY + z0 * cosY;
        const y2 = y0 * cosX - z1 * sinX;
        const z2 = y0 * sinX + z1 * cosX;

        const depth = (z2 + 1.35) / 2.35; // 0..1
        projected.push({
          sx: cx + x1 * baseR,
          sy: cy + y2 * baseR,
          z: z2,
          alpha: 0.16 + depth * 0.84,
          dotR: 0.9 + depth * 2.1,
          warm: (y2 + 1) * 0.5
        });
      }
      projected.sort((a, b) => a.z - b.z);

      for (let i = 0; i < projected.length; i += 1) {
        const pt = projected[i];
        // Blend warm coral (#ff5864) -> sunset amber (#ff9e68)
        const g = Math.round(88 + pt.warm * 94);
        const b = Math.round(100 + pt.warm * 14);
        ctx.fillStyle = `rgba(255, ${g}, ${b}, ${pt.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, pt.dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      orbRaf = requestAnimationFrame(frame);
    }
    orbRaf = requestAnimationFrame(frame);
  }

  function playMatchingOrb(durationMs = 950) {
    const overlay = document.getElementById('orbInterstitial');
    const canvas = document.getElementById('roomieOrbCanvas');
    const statusEl = document.getElementById('orbStatusText');
    if (!overlay || !canvas || prefersReduced()) {
      return Promise.resolve();
    }

    const steps = [
      '比對作息節奏與冷氣溫度…',
      '計算預算重疊與生活公約…',
      '完成室友合拍度排序'
    ];
    let stepIdx = 0;
    if (statusEl) statusEl.textContent = steps[0];

    stopOrb();
    overlay.classList.remove('hidden');
    renderOrb(canvas);

    orbStatusTimer = setInterval(() => {
      stepIdx = Math.min(steps.length - 1, stepIdx + 1);
      if (statusEl) statusEl.textContent = steps[stepIdx];
    }, Math.max(280, Math.floor(durationMs / steps.length)));

    return new Promise((resolve) => {
      setTimeout(() => {
        stopOrb();
        overlay.classList.add('hidden');
        resolve();
      }, durationMs);
    });
  }

  /* 2. Match Celebration Distortion Wave */
  function triggerMatchWave() {
    const card = document.querySelector('#matchModal .match-celebration-card');
    if (!card || prefersReduced()) return;
    card.classList.remove('wave-burst');
    void card.offsetWidth;
    card.classList.add('wave-burst');
  }

  /* 3. Gooey Spring-Sliding Capsule Tabs */
  function syncTabThumb(container, animateStretch) {
    if (!container) return;
    const active = container.querySelector('.seg-tab.active');
    if (!active) return;

    const w = active.offsetWidth;
    const x = active.offsetLeft;
    if (w <= 0) return;

    let thumb = container.querySelector('.roomie-tab-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'roomie-tab-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      container.insertBefore(thumb, container.firstChild);
      container.classList.add('has-thumb');
    }
    thumb.style.width = `${w}px`;
    thumb.style.setProperty('--tx', `${x}px`);
    thumb.style.transform = `translate3d(${x}px, 0, 0)`;

    if (animateStretch && !prefersReduced()) {
      thumb.classList.remove('stretch');
      void thumb.offsetWidth;
      thumb.classList.add('stretch');
    }
  }

  function initSlidingTabs() {
    const selectors = ['.sidebar-tabs', '.auth-tabs'];
    selectors.forEach((sel) => {
      const wrap = document.querySelector(sel);
      if (!wrap) return;
      const mo = new MutationObserver(() => syncTabThumb(wrap, true));
      wrap.querySelectorAll('.seg-tab').forEach((btn) => {
        mo.observe(btn, { attributes: true, attributeFilter: ['class'] });
      });
      requestAnimationFrame(() => syncTabThumb(wrap, false));
    });
    global.addEventListener('resize', () => {
      selectors.forEach((sel) => syncTabThumb(document.querySelector(sel), false));
    });
  }

  /* 4. Magnetic Card-to-Dock Drag Coupling */
  function updateDockPull(dx, dy) {
    const btnNope = document.getElementById('btnNope');
    const btnLike = document.getElementById('btnLike');
    const btnSuper = document.getElementById('btnSuperLike');

    const likePull = Math.max(0, Math.min(1, (dx - 18) / 100));
    const nopePull = Math.max(0, Math.min(1, (-dx - 18) / 100));
    const superPull = (dy < -24 && Math.abs(dx) < 85) ? Math.max(0, Math.min(1, (-dy - 24) / 90)) : 0;

    [
      [btnLike, likePull],
      [btnNope, nopePull],
      [btnSuper, superPull]
    ].forEach(([btn, pull]) => {
      if (!btn) return;
      btn.style.setProperty('--pull', pull.toFixed(3));
      btn.classList.toggle('is-pulling', pull > 0.04);
    });
  }

  function resetDockPull() {
    ['btnLike', 'btnNope', 'btnSuperLike'].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.style.setProperty('--pull', '0');
      btn.classList.remove('is-pulling');
    });
  }

  /* 5. Progressive Image Blur-to-Crisp Reveal */
  function enhanceImages(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const imgs = scope.querySelectorAll('.slide-photo-bg img, .match-tile img, .detail-hero img, .verify-email-figure img');
    imgs.forEach((img) => {
      if (img.dataset.motionBound) return;
      img.dataset.motionBound = '1';

      const markDone = () => {
        img.classList.remove('img-reveal-pending');
        img.classList.add('img-reveal-done');
      };
      if (img.complete && img.naturalWidth > 0) {
        if (!prefersReduced()) {
          img.classList.add('img-reveal-pending');
          requestAnimationFrame(() => requestAnimationFrame(markDone));
        } else {
          markDone();
        }
      } else {
        img.classList.add('img-reveal-pending');
        img.addEventListener('load', markDone, { once: true });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSlidingTabs();
    enhanceImages(document);
  });

  global.RoomieMotion = {
    playMatchingOrb,
    triggerMatchWave,
    syncTabThumb,
    updateDockPull,
    resetDockPull,
    enhanceImages
  };
})(window);
