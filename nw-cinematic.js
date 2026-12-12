/* The active drawing is based only on native scroll. Unenhanced links stay drawn. */
(() => {
  'use strict';
  const diagram = document.querySelector('#architecture .netCanvas');
  if (!diagram) return;
  const section = diagram.closest('#architecture');
  const clamp = n => Math.max(0, Math.min(n, 1));
  const nodeStarts = [0, .04, .34, .60, .68];
  const paths = Array.from(diagram.querySelectorAll('.trunk'), (el, i) => ({
    el, start: i % 4 < 2 ? .06 : .49
  }));
  const nodes = Array.from(diagram.querySelectorAll('.netNode'), (el, i) => ({
    el, start: nodeStarts[i]
  }));
  let raf = 0;
  function draw() {
    raf = 0;
    // Measure once, even after jumping past the whole diagram. Only update
    // segments in their active phase; completed links stay put in both layouts.
    const r = diagram.getBoundingClientRect();
    const progress = clamp((innerHeight * .93 - r.top) / (r.height * .78 + innerHeight * .22));
    const value = progress.toFixed(4);
    if (value === section.dataset.progress) return;
    section.dataset.progress = value;
    for (const path of paths) {
      const offset = Math.round(1000 * (1 - clamp((progress - path.start) / .45)));
      if (path.offset === offset) continue;
      path.offset = offset;
      path.el.style.strokeDashoffset = String(offset);
    }
    for (const node of nodes) {
      const amount = clamp((progress - node.start) / .29);
      if (node.amount === amount) continue;
      node.amount = amount;
      node.el.style.setProperty('--focus', amount.toFixed(4));
      node.el.classList.toggle('lit', amount > .75);
    }
  }
  function queue() { if (!raf) raf = requestAnimationFrame(draw); }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  addEventListener('pageshow',queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(section);
  draw();
})();
