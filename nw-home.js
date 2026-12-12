// Scroll reveals a whole workspace. Only the visitor switches views.
(() => {
  'use strict';
  const hero = document.querySelector('#home');
  const stage = document.querySelector('#platform');
  if (!stage) return;
  const surface = stage.querySelector('.console');
  const controls = stage.querySelector('.pf-tools');
  const views = [...controls.querySelectorAll('[data-view]')];
  const screens = [...surface.querySelectorAll('[data-screen]')];
  function select(view) {
    views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
    screens.forEach(pane => { pane.hidden = pane.dataset.screen !== view.dataset.view; });
  }
  views.forEach(view => view.addEventListener('click', () => select(view)));
  select(views[0]);
  controls.hidden = false;

  let frame = 0;
  function render() {
    frame = 0;
    const bounds = hero.getBoundingClientRect();
    const drift = Math.min(1, Math.max(0, -bounds.top / bounds.height)).toFixed(4);
    if (hero.style.getPropertyValue('--drift') !== drift) hero.style.setProperty('--drift',drift);
    // Layout offsets don't include the transform on the workspace. Measuring
    // its projected rectangle fed the previous frame back into the next one.
    const wrapper = surface.parentElement;
    const top = wrapper.getBoundingClientRect().top + surface.offsetTop - wrapper.offsetTop;
    const visible = innerHeight - top;
    const travel = Math.min(surface.offsetHeight * .62, innerHeight * .65);
    const progress = Math.max(0, Math.min(1, visible / Math.max(1, travel)));
    if (progress >= .65) stage.classList.add('in-view');
    const key = progress.toFixed(4);
    if (key === stage.dataset.progress) return;
    stage.dataset.progress = key;
    surface.style.setProperty('--pf-angle', (1 - progress) * 14 + 'deg');
    surface.style.setProperty('--pf-scale', (.88 + .12 * progress).toFixed(5));
  }
  function update() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('pageshow', update);
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(stage);
  render();
  stage.dataset.sequenceReady = 'true';
})();
