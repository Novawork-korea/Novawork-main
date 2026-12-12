// A single order follows native scroll. No wheel, touch or history overrides.
(() => {
  'use strict';
  const section = document.querySelector('[data-nw-sequence]');
  if (!section) return;
  const stage = section.querySelector('.stage');
  const path = stage.querySelector('.route');
  const steps = [...stage.querySelectorAll('.scene')];
  const header = document.querySelector('.site-header');
  const vertical = matchMedia('(max-width: 680px)');
  const clamp = n => Math.max(0, Math.min(1, n));
  let frame = 0;
  let last = -1;

  function render() {
    frame = 0;
    const h = window.innerHeight;
    const rect = section.getBoundingClientRect();
    const line = path.getBoundingClientRect();
    const column = vertical.matches;
    const pinned = !column && getComputedStyle(stage).position === 'sticky';
    const anchors = steps.map(step => step.getBoundingClientRect());
    let progress;
    if (column) {
      progress = (h * .52 - line.top) / Math.max(line.height, 1);
    } else if (pinned) {
      // Begin on entry; the rule must move on the very first pinned wheel tick.
      const lead = h * .115;
      const start = header.getBoundingClientRect().height;
      progress = (start + lead - rect.top) / Math.max(rect.height - h + start, 1);
    } else {
      // Short windows: highlight while the actual order contents are in view.
      const first = Math.min(h * .86, h - 28);
      const travel = Math.max(1, Math.min(h * .72, first + line.top - rect.bottom + h));
      progress = (first - line.top) / travel;
    }
    progress = clamp(progress);
    const distance = progress * (column ? line.height : line.width);
    let active = 0;
    anchors.forEach((box, index) => {
      const threshold = column ? box.top + 14 - line.top : box.left - line.left;
      if (distance >= threshold - .5) active = index;
    });
    if (active !== last) {
      steps.forEach((step, index) => {
        step.classList.toggle('active', index === active);
        step.classList.toggle('past', index < active);
      });
      last = active;
    }
    const value = progress.toFixed(5);
    if (section.dataset.progress !== value) {
      section.style.setProperty('--progress', progress * 100 + '%');
      section.dataset.progress = value;
    }
    section.dataset.sequenceReady = 'true';
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', () => {
    if (frame) cancelAnimationFrame(frame);
    render();
  });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    [header, section, stage, document.querySelector('.hero')].forEach(el => observer.observe(el));
  }
  render();
})();
