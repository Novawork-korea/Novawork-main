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
  const workspace = one('.console');
  let resize;
  function select(view, animate = true) {
    const before = animate && workspace.offsetHeight;
    resize?.cancel();
    views.forEach(button => button.setAttribute('aria-pressed', String(button === view)));
    screens.forEach(pane => {
      pane.hidden = pane.dataset.screen !== view.dataset.view;
      pane.classList.toggle('switching', animate && !pane.hidden);
    });
    view.classList.remove('updated');
    if (animate && workspace.animate) {
      resize = workspace.animate([
        {height: before + 'px', overflow:'clip'},
        {height: workspace.offsetHeight + 'px', overflow:'clip'}
      ], {duration:380, easing:'cubic-bezier(.22,.8,.24,1)'});
    }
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
  function requestReview() {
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
  }
  function approve() {
    if (state !== 'pending') return;
    record('팀장 승인','운영기획팀에 승인본 공유');
    paint('accepted','팀장 승인 · 버전 ' + version + ' 공유 완료');
  }
  function reject() {
    if (state !== 'pending') return;
    revisionReady = false;
    record('팀장 반려','재고 차이 사유 보완 요청');
    paint('returned','팀장 의견 · 재고 차이 사유를 추가해 주세요.');
  }
  review.addEventListener('click', requestReview);
  for (const [button, action] of [[one('[data-approve]'), approve], [one('[data-reject]'), reject]]) {
    button.addEventListener('click', () => {
      action();
      review.focus({preventScroll:true});
    });
  }
  review.hidden = one('.approval').hidden = false;
  paint('draft','담당자 · 나　→　검토자 · 팀장');

  // Reuse the state machine. Automatic decisions never focus hidden controls
  // or generate synthetic clicks (including analytics events).
  const report = one('#my-work .highlight');
  const step = (delay, action) => ({
    target: report, delay, ratio:.58,
    run() {
      action();
      for (const element of [status, one('.pf-task strong')]) {
        element.animate?.([{opacity:.15, transform:'translateY(10px)'}, {opacity:1, transform:'none'}],
          {duration:380, easing:'cubic-bezier(.18,.76,.24,1)'});
      }
    }
  });
  window.nwTour?.(stage, [
    step(900, requestReview),
    step(1370, reject),
    step(1850, requestReview),
    step(1440, approve),
    {target:report, delay:1570, run:() => select(views[1])},
    {target:one('#our-work .highlight'), delay:1880, run:() => select(views[2])}
  ], {afterScroll:true});

  // The public demo is entirely local. Nothing is sent to the consultation form.
  const flow = document.querySelector('#workflow');
  if (!flow) return;
  const buttons = Array.from(flow.querySelectorAll('.sequence button'));
  const scenes = Array.from(flow.querySelectorAll('.ship-panel'));
  const pause = flow.querySelector('#pause');
  const frame = flow.querySelector('.scene');
  const captions = ["ERP에는 240개, 물류센터에는 236개로 기록돼 있습니다. 같은 품목의 출고 수량이 4개 다릅니다.", "수량이 일치하는 항목은 제외합니다. 차이가 난 NW-022의 확인 요청만 물류팀 담당자에게 보냅니다.", "물류팀이 누락된 출고 기록 4개를 확인하고 수정 사유를 남깁니다. 팀장은 변경 전후의 수량을 보고 승인합니다.", "팀 현황에는 처리 완료로 표시합니다. 문서에는 수량이 바뀐 이유와 승인 기록을 함께 남깁니다."];
  const canPlay = !!(window.nwTour && window.IntersectionObserver);
  let playing = false, current = 0, stop = () => {};
  function show(i) {
    current = i;
    flow.dataset.scene = i;
    scenes.forEach((node,j)=>node.setAttribute('aria-hidden',String(i!==j)));
    buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    flow.querySelector('#caption').textContent = captions[i];
    scenes[0].classList.toggle('routed', i===0);
    if (i===3) {playing=false;pause.hidden=true;}
  }
  function play() {
    stop();
    playing=true;
    pause.hidden=false;
    pause.textContent='일시 정지 Ⅱ';
    const steps=[];
    if (current===0 && !scenes[0].classList.contains('routed')) {
      steps.push({target:frame,ratio:.45,delay:110,run:()=>show(0)});
    }
    for (let i=current+1; i<4; i++) {
      steps.push({target:frame,ratio:.45,delay:i===3?3000:2800,run:()=>show(i)});
    }
    stop=window.nwTour(frame,steps);
  }
  function halt() {
    stop();playing=false;
    pause.textContent='이어서 보기 ▷';
    pause.hidden=!canPlay || current===3;
  }
  flow.querySelector('.sequence').hidden=false;
  buttons.forEach((button,i)=>{
    button.addEventListener('focus',()=>{if(playing)halt()});
    button.addEventListener('click',()=>{show(i);halt()});
  });
  pause.addEventListener('click',()=>{if(playing)halt();else play()});
  if(canPlay)play();else show(0);

  const steps = document.querySelector('.phase-select');
  const output = document.querySelector('#approach .output');
  if (!steps || !output) return;
  steps.hidden=false;
  const phases=Array.from(steps.querySelectorAll('button'));
  function choose(button){
    phases.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    output.querySelector('b').textContent=button.querySelector('span').textContent;
    output.querySelector('p').textContent=button.dataset.description;
    output.animate?.([{opacity:.2,transform:'translateY(14px)'},{opacity:1,transform:'none'}],
      {duration:400,easing:'cubic-bezier(.18,.78,.23,1)'});
  }
  phases.forEach(b=>b.addEventListener('click',()=>choose(b)));
  window.nwTour?.(steps,phases.slice(1).map(button=>({
    target: output,ratio:.65,delay:2800,run:()=>choose(button)
  })));
})();
