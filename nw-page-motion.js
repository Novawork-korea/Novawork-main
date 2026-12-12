/* Keep each example in its own details element for a complete no-script document. */
(() => {
  'use strict';
  const steps = Array.from(document.querySelectorAll('#milestones details'));
  const paper = document.getElementById('paper');
  if (!steps.length || !paper) return;
  const timeline = paper.closest('.timeline');
  const inHash = () => steps.find(el => '#' + el.id === location.hash);
  const render = step => {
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
  steps.forEach(step => {
    step.addEventListener('toggle', () => {
      if (!step.open) return;
      // Keep older browsers without native details grouping in sync.
      steps.forEach(other => { if (other !== step) other.open = false; });
      render(step);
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
    target.open = true;
    target.scrollIntoView({block: 'start'});
  });
})();
