// The page's small motions, wired from data attributes so the markup stays declarative.
//   data-reveal        fades/wipes in when it scrolls into view (CSS in global.css, "Motion")
//   data-count="300"   counts up from zero and pops when revealed; data-pad pads with zeros
//   data-tilt          leans toward the pointer in 3D (fine pointers only)
//   data-swap          cycles its child words in place
//   data-done          swaps its icon to a check for a moment after a click (the CV download)
//   .skel              a skeleton until the image inside it has loaded
// Reduced motion: everything shows at once, numbers land at their final value, nothing cycles.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

// ── Count up ──
const count = (el: HTMLElement) => {
  const target = Number(el.dataset.count);
  const pad = Number(el.dataset.pad ?? 0);
  const decimals = (el.dataset.count!.split('.')[1] ?? '').length;
  const fmt = (n: number) => n.toFixed(decimals).padStart(pad, '0');
  if (reduce || !Number.isFinite(target)) return;
  const ms = 900 + Math.min(target, 400);
  const t0 = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    el.textContent = fmt(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = fmt(0);
  requestAnimationFrame(tick);
};

// ── Reveal on scroll ──
const reveal = (el: Element) => {
  el.classList.add('is-in');
  el.querySelectorAll<HTMLElement>('[data-count]').forEach(count);
  if (el instanceof HTMLElement && el.dataset.count) count(el);
};
const targets = document.querySelectorAll('[data-reveal]');
if (reduce || !('IntersectionObserver' in window)) {
  targets.forEach(reveal);
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        reveal(e.target);
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  targets.forEach((el) => io.observe(el));
}

// ── 3D tilt ──
if (finePointer && !reduce) {
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 8;
    let frame = 0;
    el.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', `${(x - 0.5) * max * 2}deg`);
        el.style.setProperty('--rx', `${(0.5 - y) * max * 2}deg`);
        el.style.setProperty('--gx', `${x * 100}%`);
        el.style.setProperty('--gy', `${y * 100}%`);
        el.classList.add('is-tilting');
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      el.classList.remove('is-tilting');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  });
}

// ── Word swap ──
if (!reduce) {
  document.querySelectorAll<HTMLElement>('[data-swap]').forEach((el) => {
    const words = [...el.children] as HTMLElement[];
    if (words.length < 2) return;
    let i = 0;
    window.setInterval(() => {
      if (document.hidden) return;
      words[i].classList.remove('is-on');
      words[i].classList.add('is-off');
      const prev = words[i];
      window.setTimeout(() => prev.classList.remove('is-off'), 600);
      i = (i + 1) % words.length;
      words[i].classList.add('is-on');
    }, Number(el.dataset.swap) || 2400);
  });
}

// ── Icon swap after a download ──
document.querySelectorAll<HTMLElement>('[data-done]').forEach((el) => {
  let timer = 0;
  el.addEventListener('click', () => {
    el.classList.add('is-done');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => el.classList.remove('is-done'), 2600);
  });
});

// ── Skeletons ──
document.querySelectorAll<HTMLElement>('.skel').forEach((wrap) => {
  const img = wrap.querySelector('img');
  if (!img) return;
  const done = () => wrap.classList.add('is-loaded');
  if (img.complete && img.naturalWidth > 0) done();
  else {
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  }
});
