/* Native scrolling draws the routes. A visible request sends a pulse along them. */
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
  const pulses = paths.map(({el}) => {
    const pulse = el.cloneNode(false);
    pulse.setAttribute('class','signal');
    el.after(pulse);
    return pulse;
  });
  function transmit() {
    diagram.classList.add('transmitting');
    pulses.forEach((pulse, i) => {
      pulse.animate?.([{strokeDashoffset:'180'}, {strokeDashoffset:'-1000'}],
        {duration:530, delay:i % 4 < 2 ? 0 : 360, easing:'ease-in-out'});
    });
  }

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
    function decide(choice) {
      const button = buttons[choice];
      if (button.getAttribute('aria-pressed') === 'true') return;
      transmit();
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      state.textContent = button.textContent;
      button.animate?.([{transform:'scale(.9)'}, {transform:'scale(1)'}], {duration:300,easing:'ease-out'});
      outputs.forEach((item, index) => {
        const [action, detail] = entries[choice][index];
        item.querySelector('b').textContent = action;
        item.querySelector('small').textContent = detail;
        item.animate?.([{opacity: .35, transform: 'translateY(17px)'}, {opacity: 1, transform: 'none'}],
          {duration: 450, delay: 160 + 80*index, fill:'backwards', easing: 'cubic-bezier(.2,.8,.25,1)'});
      });
      summary.textContent = button.textContent + '. ' + outputs.map((item, index) =>
        [item.querySelector('span').textContent, ...entries[choice][index]].join(', ')).join('. ');
    }
    buttons.forEach((button, choice) => button.addEventListener('click', () => decide(choice)));
    selector.hidden = false;
    summary.hidden = false;
    const frame = (delay, run) => ({target:diagram, ratio:.66, delay, run});
    window.nwTour?.(diagram, [
      frame(280, transmit),
      frame(1640, () => decide(1)),
      frame(1820, () => {
        diagram.querySelector('.edition span').textContent = 'v3';
        decide(0);
      }),
      frame(1390, () => decide(2))
    ]);
  }
  // Keep all three examples in the document and readable without scripts.
  // A selection only highlights a stage; it never changes real permissions.
  for (const track of document.querySelectorAll('#operations .policy-track')) {
    const steps = [...track.querySelectorAll('.policy-step')];
    const controls = steps.map((step, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.append(step.querySelector('span'), step.querySelector('b'));
      step.prepend(button);
      button.addEventListener('click', () => select(index));
      return button;
    });
    function select(index) {
      if (controls[index].getAttribute('aria-pressed') === 'true') return;
      steps.forEach((step, i) => {
        step.classList.toggle('active', i <= index);
        controls[i].setAttribute('aria-pressed', String(i === index));
      });
      const label = controls[index].querySelector('b');
      const vertical = matchMedia('(max-width:680px)').matches;
      label.animate?.([
        {opacity:.4, transform:vertical ? 'translateY(-13px)' : 'translateX(-19px)'},
        {opacity:1, transform:'none'}
      ], {duration:520, easing:'cubic-bezier(.22,.75,.24,1)'});
    }
    window.nwTour?.(track, steps.map((step, i) => ({
      target:step, ratio:.6, delay:i ? 2400 : 220, run:() => select(i)
    })), {skipPast:true});
  }

  let raf = 0;
  function draw() {
    raf = 0;
    // Measure once, even after jumping past the whole diagram. Only update
    // segments in their active phase; completed links stay put in both layouts.
    const r = diagram.getBoundingClientRect();
    if (r.top >= innerHeight || r.bottom <= 0) diagram.classList.remove('transmitting');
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
