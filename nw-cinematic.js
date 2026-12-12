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
  const nodes = Array.from(diagram.querySelectorAll('.source,.report,.outcome'), (el, i) => ({
    el, start: nodeStarts[i]
  }));

  // A role comparison, independent of the live portal and the home demo.
  const selector = diagram.querySelector('.decision');
  if (selector) {
    const buttons = [...selector.querySelectorAll('button')];
    const state = diagram.querySelector('[data-decision]');
    const summary = section.querySelector('.decision-summary');
    const outputs = [...diagram.querySelectorAll('.outcome')];
    const entries = [
      outputs.map(item => [item.querySelector('b').textContent, item.querySelector('small').textContent]),
      [['수정 후 재제출', '반려 사유 확인'], ['재검토 대기', '수정본 제출 후 검토']],
      [['승인본 공유', '권한이 있는 부서만'], ['결재 이력 확인', '승인본 수정 불가']]
    ];
    buttons.forEach((button, choice) => button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      state.textContent = button.textContent;
      outputs.forEach((item, index) => {
        const [action, detail] = entries[choice][index];
        item.querySelector('b').textContent = action;
        item.querySelector('small').textContent = detail;
        item.animate?.([{opacity: .45, transform: 'translateY(8px)'}, {opacity: 1, transform: 'translateY(0)'}],
          {duration: 300, easing: 'cubic-bezier(.2,.8,.25,1)'});
      });
      summary.textContent = button.textContent + '. ' + outputs.map((item, index) =>
        [item.querySelector('span').textContent, ...entries[choice][index]].join(', ')).join('. ');
    }));
    selector.hidden = false;
    summary.hidden = false;
  }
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
