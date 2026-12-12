// Local illustration only. A review is never sent or stored.
(() => {
  'use strict';
  const stage = document.querySelector('#platform');
  if (!stage) return;
  const controls = stage.querySelector('.pf-tools');
  const views = [...controls.querySelectorAll('[data-view]')];
  const screens = [...stage.querySelectorAll('[data-screen]')];
  function select(view, animate = true) {
    views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
    screens.forEach(pane => {
      pane.hidden = pane.dataset.screen !== view.dataset.view;
      pane.classList.toggle('switching', animate && !pane.hidden);
    });
  }
  views.forEach(view => view.addEventListener('click', () => select(view)));
  select(views[0], false);
  controls.hidden = false;

  const review = stage.querySelector('[data-review]');
  const status = stage.querySelector('[role="status"]');
  const next = stage.querySelector('[data-next]');
  const initial = next.textContent;
  let requested = false;
  review.addEventListener('click', () => {
    requested = !requested;
    review.textContent = requested ? '요청 취소' : '검토 요청';
    stage.querySelectorAll('[data-review-state]').forEach(node => {
      node.textContent = requested ? '검토 중' : '작성 중';
    });
    stage.querySelector('[data-owner]').textContent = requested ? '검토자 · 팀장' : '담당자 · 나';
    stage.querySelector('[data-record]').hidden = !requested;
    next.textContent = requested ? '팀장이 보고서 버전 2를 검토하고 의견을 남깁니다.' : initial;
    status.textContent = requested
      ? '팀 현황에 검토자가 표시되고 자료 공유에 요청 기록이 추가됐습니다.'
      : '검토 요청을 취소했습니다. 보고서는 다시 작성 중입니다.';
    stage.classList.toggle('reviewing', requested);
  });
  review.hidden = status.hidden = false;
})();
