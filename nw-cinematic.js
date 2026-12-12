/* The active drawing is based only on native scroll. Unenhanced links stay drawn. */
(() => {
  'use strict';
  const section = document.querySelector('#architecture');
  if (!section) return;
  const diagram = section.querySelector('.netCanvas');
  const paths = Array.from(diagram.querySelectorAll('.trunk'));
  const nodes = Array.from(diagram.querySelectorAll('.netNode'));
  const clamp = n => Math.max(0,Math.min(n,1));
  let raf = 0;
  function draw() {
    raf = 0;
    const r = diagram.getBoundingClientRect();
    const progress = clamp((innerHeight * .93 - r.top) / (r.height * .78 + innerHeight * .22));
    const value = progress.toFixed(4);
    if (value === section.dataset.progress) return;
    section.dataset.progress = value;
    paths.forEach((path, i) => {
      const phase = clamp((progress - (i % 4 < 2 ? .06 : .49)) / .45);
      path.style.strokeDashoffset = String(1000 * (1-phase));
    });
    nodes.forEach((node,i) => {
      const amount = clamp((progress - [0,.04,.34,.60,.68][i]) / .29);
      node.style.setProperty('--focus', amount.toFixed(4));
      node.classList.toggle('lit',amount > .75);
    });
  }
  function queue() { if (!raf) raf = requestAnimationFrame(draw); }
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  addEventListener('pageshow',queue);
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(section);
  draw();
})();
