// The report is a local example. No submission, persistence or navigation.
(() => {
  'use strict';
  const stage = document.querySelector('#platform');
  if (!stage) return;
  const one = selector => stage.querySelector(selector);
  const all = selector => [...stage.querySelectorAll(selector)];
  const controls = one('.pf-tools');
  const views = all('[data-view]');
  const screens = all('[data-screen]');
  function select(view, animate = true) {
    views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
    screens.forEach(pane => {
      pane.hidden = pane.dataset.screen !== view.dataset.view;
      pane.classList.toggle('switching', animate && !pane.hidden);
    });
    view.classList.remove('updated');
  }
  views.forEach(view => view.addEventListener('click', () => select(view)));
  select(views[0], false);
  controls.hidden = false;

  const review = one('[data-review]');
  const status = one('[role="status"]');
  const judge = one('.judge');
  const history = one('[data-log]');
  const originalLog = [...history.children];
  const originalNext = one('[data-next]').textContent;
  const labels = { draft: '작성 중', pending: '검토 중', returned: '반려', accepted: '승인 완료' };
  let state = 'draft';
  let version = 2;
  let revisionReady = false;

  function record(title, detail) {
    const row = document.createElement('div');
    row.dataset.record = '';
    const dt = document.createElement('dt');
    dt.textContent = 'v' + version;
    const dd = document.createElement('dd');
    dd.textContent = title;
    const note = document.createElement('span');
    note.textContent = detail;
    dd.append(note);
    row.append(dt, dd);
    history.prepend(row);
  }

  function paint(nextState, message) {
    state = nextState;
    stage.dataset.state = state;
    const pending = state === 'pending';
    const approved = state === 'accepted';
    const returned = state === 'returned';
    review.textContent = pending ? '요청 취소' : approved ? '다시 체험' : returned ? (revisionReady ? '재제출' : '보완 후 재제출') : '검토 요청';
    judge.hidden = !pending;
    all('[data-review-state]').forEach(el => {el.textContent = labels[state];});
    all('[data-version]').forEach(el => {el.textContent = '버전 ' + version;});
    one('[data-edited]').textContent = version === 2 ? '오늘 09:10' : '방금 수정';
    one('[data-done]').textContent = approved ? '2' : '1';
    one('[data-next]').textContent = pending ? '팀장이 버전 ' + version + '을 검토합니다.'
      : approved ? '승인본을 팀에 공유했습니다. 남은 업무는 재고 차이 확인입니다.'
      : revisionReady ? '수정한 보고서를 팀장에게 다시 제출합니다.'
      : returned ? '담당자가 재고 차이 사유를 보완한 후 다시 제출합니다.' : originalNext;
    status.textContent = message;
    views.slice(1).forEach(view => view.classList.toggle('updated',state !== 'draft'));
  }
  review.addEventListener('click', () => {
    if (state === 'accepted') {
      version = 2;
      revisionReady = false;
      history.replaceChildren(...originalLog);
      paint('draft','담당자 · 나　→　검토자 · 팀장');
    } else if (state === 'pending') {
      history.querySelector('[data-record]')?.remove();
      paint(revisionReady ? 'returned' : 'draft', revisionReady
        ? '재제출 취소 · 보완한 문서는 유지됩니다.' : '요청 취소 · 담당자에게 돌아왔습니다.');
    } else {
      const resubmit = state === 'returned';
      if (resubmit && !revisionReady) {
        version += 1;
        record('수정본 저장','담당자 · 재고 차이 사유 추가');
        revisionReady = true;
      }
      record(resubmit ? '검토 재요청' : '검토 요청','담당자 → 팀장');
      paint('pending', '팀장 화면 · 버전 ' + version + ' 검토');
    }
  });
  one('[data-approve]').addEventListener('click', () => {
    if (state !== 'pending') return;
    record('팀장 승인','운영기획팀에 승인본 공유');
    paint('accepted','팀장 승인 · 버전 ' + version + ' 공유 완료');
    review.focus({preventScroll:true});
  });
  one('[data-reject]').addEventListener('click', () => {
    if (state !== 'pending') return;
    revisionReady = false;
    record('팀장 반려','재고 차이 사유 보완 요청');
    paint('returned','팀장 의견 · 재고 차이 사유를 추가해 주세요.');
    review.focus({preventScroll:true});
  });
  review.hidden = one('.approval').hidden = false;
  paint('draft','담당자 · 나　→　검토자 · 팀장');
})();
