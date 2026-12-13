/* Keep each example in its own details element for a complete no-script document. */
(() => {
  'use strict';
  const steps = Array.from(document.querySelectorAll('#milestones details'));
  const paper = document.getElementById('paper');
  if (!steps.length || !paper) return;
  const timeline = paper.closest('.timeline');
  const list = document.getElementById('milestones');
  const inHash = () => steps.find(el => '#' + el.id === location.hash);
  let active;
  const render = step => {
    if (active === step) return;
    active?.classList.remove('showing');
    active = step;
    step.classList.add('showing');
    const panel = step.querySelector('.smallPaper .panel').cloneNode(true);
    panel.classList.add('appear');
    paper.replaceChildren(panel);
    paper.hidden = false;
    timeline.classList.add('linked');
  };
  const specificStep = inHash();
  if (specificStep) {
    steps.forEach(step => { step.open = step === specificStep; });
  }
  render(specificStep || steps.find(el => el.open) || steps[0]);
  // Leave earlier sections expanded. Closing one above the reader would shift
  // the next heading by an entire example on a phone.
  const auto = new Set();
  const stop = !specificStep && window.nwTour?.(timeline, steps.slice(1).map(step => ({
    target: step.querySelector('summary'),
    ratio: .6,
    delay: 2200,
    run() {
      paper.setAttribute('aria-live', 'off');
      auto.add(step);
      step.removeAttribute('name');
      step.open = true;
      render(step);
    }
  })), {skipPast: true});
  function manual() {
    if (stop) stop();
    paper.setAttribute('aria-live', 'polite');
    auto.clear();
  }
  function select(step) {
    // Restore the native single-choice group on a direct selection.
    steps.forEach(other => { if (other !== step) other.open = false; });
    steps.forEach(other => { other.setAttribute('name', 'phase'); });
    step.open = true;
    render(step);
  }
  list.addEventListener('click', event => {
    if (event.target.closest('summary')) manual();
  });
  steps.forEach(step => {
    step.addEventListener('toggle', () => {
      if (auto.has(step)) return;
      if (!step.open) {
        const fallback = steps.find(other => other.open);
        if (active === step && fallback) render(fallback);
        return;
      }
      select(step);
      const bar = document.querySelector('.site-header');
      if (step.querySelector('summary').matches(':focus') &&
          step.getBoundingClientRect().top < (bar ? bar.offsetHeight : 0)) {
        step.scrollIntoView({block: 'start'});
      }
    });
  });
  window.addEventListener('hashchange', () => {
    const target = inHash();
    if (!target) return;
    manual();
    select(target);
    target.scrollIntoView({block: 'start'});
  });
})();
