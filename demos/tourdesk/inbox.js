const samples = [
  ['INQ-1201','Haru Travel','봄 시즌 단체 팸투어 일정 문의','2026-12-07','10:42','상품 문의','신규','Yuki Tanaka','haru','일본어','김지우',
    'ご担当者様\n来年4月、旅行会社の担当者12名で韓国を訪問する予定です。地域の文化体験と宿泊施設の視察を含む、2泊3日のファムツアーは可能でしょうか。候補日と申込方法をお知らせください。','안녕하세요. 내년 4월 여행사 담당자 12명이 한국을 방문할 예정입니다. 지역 문화 체험과 숙박시설 답사를 포함하는 2박 3일 팸투어가 가능한지, 후보 일정과 신청 방법을 알려주시기 바랍니다.','내년 4월, 여행사 담당자 12명을 위한 2박 3일 팸투어 후보 일정과 신청 방법 요청.','田中様\nお問い合わせありがとうございます。4月の視察について、ご希望の訪問日を2〜3案お知らせいただけますでしょうか。文化体験と宿泊施設の視察を含む行程の可否を確認し、申込方法とあわせてご案内いたします。'],
  ['INQ-1202','Meridian Routes','2027 여행 상품 영문 자료 요청','2026-12-07','09:31','자료 요청','신규','Amelia Clarke','meridian','영어','이수현',
    'Hello,\nWe are preparing our 2027 Korea catalogue. Could you share an English trade brochure and images that we may use in our print catalogue? We would appreciate the image credit requirements as well.','안녕하세요. 2027년 한국 여행 상품 카탈로그를 준비하고 있습니다. 영문 여행업계 브로슈어, 인쇄물에 사용 가능한 이미지와 출처 표기 조건을 요청드립니다.','2027년 카탈로그에 사용할 영문 브로슈어, 인쇄용 사진 및 이미지 이용 조건 요청.','Dear Amelia,\nThank you for reaching out. Could you confirm your print deadline and the destinations you plan to feature? We will check the available English materials and image permissions, then share the appropriate files and credit details.'],
  ['INQ-1203','Formosa Trip Lab','현지 설명회 공동 개최 제안','2026-12-06','16:18','협력 제안','검토 중','Lin Ya-Ting','formosa','중국어','박민재',
    '您好，我們希望明年三月在台北共同舉辦一場旅遊同業說明會，預計邀請三十家旅行社。請問貴方是否有意參與？也請提供適合討論的時間。','안녕하세요. 내년 3월 타이베이에서 여행사 약 30곳을 초청해 공동 관광 설명회를 개최하고자 합니다. 참여 의향과 협의 가능한 일정을 알려주시기 바랍니다.','내년 3월 타이베이 여행사 30곳 대상 공동 설명회 참여 및 사전 협의 요청.','林小姐您好，\n謝謝您的合作提案。為便於內部討論，煩請提供活動日期、預計流程及雙方分工。我們將確認後與您聯繫，安排下一次會議。'],
  ['INQ-1204','Cedar Lane Travel','채식 식단이 가능한 단체 식당 문의','2026-12-05','11:05','상품 문의','신규','Evan Miller','cedarlane','영어','김지우',
    'Hi team,\nA group of 18 guests will visit in May. Four guests require vegetarian meals. Could you advise on group dining options and how far in advance we should book?','안녕하세요. 5월에 18명이 방문할 예정이며 4명은 채식 식단이 필요합니다. 단체 식사가 가능한 곳과 사전 예약 시점을 알려주세요.','5월 방문객 18명 중 채식 4명을 수용할 단체 식당과 예약 시점 문의.','Dear Evan,\nThank you for sharing the group details. Please let us know your visit date, preferred area and any specific dietary restrictions. We will check suitable group dining options and their booking requirements.'],
  ['INQ-1205','Aozora Holidays','겨울 캠페인 이미지 사용 범위 확인','2026-12-04','15:47','자료 요청','회신 완료','Mio Sato','aozora','일본어','이수현',
    '冬のキャンペーンで、先日いただいた画像をSNSにも掲載できますか。使用期間とクレジット表記の条件を確認したいです。','겨울 캠페인을 위해 전달받은 이미지를 SNS에도 게시할 수 있는지 궁금합니다. 사용 기간과 출처 표기 조건도 확인 부탁드립니다.','겨울 캠페인 이미지의 SNS 사용 범위, 기간 및 출처 표기 조건 확인 요청.','佐藤様\nお問い合わせありがとうございます。利用条件は画像ごとに異なるため、掲載予定の画像名とSNSアカウントをお送りください。個別に確認のうえ、使用期間と表記条件をご案内いたします。'],
  ['INQ-1206','Harbour East Travel','뉴스레터 담당자 변경 요청','2026-12-04','10:12','정보 변경','검토 중','Hannah Lee','harboureast','영어','박민재',
    'Hello, our product team has a new newsletter contact. Could you let us know how the new recipient can register and how we can stop delivery to the previous address?','안녕하세요. 상품팀의 뉴스레터 담당자가 바뀌었습니다. 새 수신자의 등록 방법과 기존 주소 수신 중단 절차를 알려주세요.','뉴스레터 담당자 변경에 따른 신규 수신 동의 및 기존 주소 수신 거부 절차 문의.','Dear Hannah,\nThe new recipient can register through our subscription form and choose a preferred language. The previous recipient can use the unsubscribe link in the latest newsletter. Please let us know if you need help with either step.'],
  ['INQ-1207','Pineway Journeys','관광 박람회 현장 미팅 요청','2026-12-03','14:23','협력 제안','회신 완료','Alex Wong','pineway','영어','김지우',
    'Hello, we are planning our appointments for the upcoming travel fair. Would your team be available for a 20-minute meeting to discuss regional itinerary partnerships?','안녕하세요. 다가오는 관광 박람회 미팅 일정을 조정하고 있습니다. 지역 여행 상품 협력을 논의할 20분 미팅이 가능할까요?','관광 박람회에서 지역 여행 상품 협력을 위한 20분 미팅 요청.','Dear Alex,\nThank you for your interest. Please send us two or three time options and the names of your attendees. We will check the team’s schedule and confirm a meeting time.'],
  ['INQ-1208','Lumen Voyage','전통 공예 체험 프로그램 문의','2026-12-02','09:54','상품 문의','회신 완료','Chen Wei','lumenvoyage','중국어','이수현',
    '您好，我們正在規劃一日文化行程，想了解傳統工藝體驗的可預約人數及是否有中文導覽。','안녕하세요. 하루 문화 여행 일정을 기획하고 있습니다. 전통 공예 체험의 예약 가능 인원과 중국어 안내 가능 여부가 궁금합니다.','전통 공예 체험의 단체 예약 인원 및 중국어 안내 가능 여부 문의.','陳先生您好，\n謝謝您的來信。請提供預計日期、人數及想體驗的工藝類型。我們將向相關單位確認可預約人數及中文導覽服務。']
];
export const inquiries = samples.map(([id,company,subject,date,time,type,status,name,mail,language,owner,original,translation,summary,reply]) => ({
  id,company,subject,date,time,type,status,name,sender:mail+'@example.com',language,owner,original,translation,summary,reply
}));

const states = ['신규','검토 중','회신 완료'];
const statusClass = {'신규':'new','검토 중':'review','회신 완료':'done'};
const symbols = {
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  back:'<path d="m13 5-7 7 7 7M6 12h15"/>',
  spark:'<path d="m12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>',
  send:'<path d="m3 10 17-7-7 17-2.6-7.4zM20 3l-9.6 9.6"/>',
  check:'<path d="m5 12 4 4L19 6"/>'
};
const ico = (key,size=16) => '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+symbols[key]+'</svg>';
const noQuote = x=>String(x??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s]);
const pill = state => '<span class="ib-pill ib-'+statusClass[state]+'">'+state+'</span>';
const shortDate = date => date.slice(5).replace('-','.');
const owners = ['김지우','이수현','박민재'];
const langTag = {영어:'en',일본어:'ja',중국어:'zh-Hant'};

export function renderInbox(el,ctx) {
  const statusById=ctx.store('inbox-status',{}); const ownerById=ctx.store('inbox-owner',{});
  const drafts=ctx.store('inbox-drafts',{}); const sent=ctx.store('inbox-sent',{});
  const statusOf = row => statusById[row.id] || row.status;
  const ownerOf = row => ownerById[row.id] || row.owner;
  const saveStatus = (id,state) => {statusById[id]=state;ctx.save('inbox-status',statusById);};
  const active = inquiries.find(row=>row.id===ctx.param);
  if(active) {renderDetail(active);return;}
  let filter=ctx.param==='pending'?'미회신':'전체', query='';
  const filters = ['전체','미회신','회신 완료'];
  const matchesFilter=(r,f)=>f==='전체'||(f==='미회신'?statusOf(r)!=='회신 완료':statusOf(r)===f);
  el.innerHTML='<section class="ib" aria-label="문의함"><div class="page-head"><h1>문의함</h1></div><div class="ib-panel"><div class="ib-toolbar"><div class="ib-tabs"></div><label class="ib-search">'+ico('search')+'<input type="search" aria-label="문의 검색" placeholder="여행사 · 제목 검색"></label></div><div class="ib-items"></div></div></section>';
  const tabs=el.querySelector('.ib-tabs'),items=el.querySelector('.ib-items');
  const renderRows=()=>{
    tabs.innerHTML=filters.map(f=>'<button type="button" data-filter="'+f+'" aria-pressed="'+(filter===f)+'">'+f+' <span>'+inquiries.filter(r=>matchesFilter(r,f)).length+'</span></button>').join('');
    const lf=query.trim().toLowerCase();
    const list=inquiries.filter(r=>matchesFilter(r,filter)&&[r.subject,r.company,r.sender,r.type,ownerOf(r)].join(' ').toLowerCase().includes(lf));
    items.innerHTML='<div class="ib-grid ib-columns" aria-hidden="true"><span>여행사 · 문의 제목</span><span>문의 유형</span><span>상태</span><span>담당자</span><span>수신 일시</span></div>'+list.map(r=>'<button type="button" class="ib-grid ib-item" data-id="'+r.id+'"><span class="ib-main"><span class="ib-company">'+r.company+'</span><b>'+r.subject+'</b></span><span class="ib-type">'+r.type+'</span><span class="ib-status">'+pill(statusOf(r))+'</span><span class="ib-owner">'+noQuote(ownerOf(r))+'</span><span class="ib-date">'+shortDate(r.date)+' <small>'+r.time+'</small></span></button>').join('')+(!list.length?'<div class="ib-empty">일치하는 문의가 없습니다.</div>':'');
  };
  renderRows();
  tabs.onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=b.dataset.filter;renderRows();tabs.querySelector('[aria-pressed="true"]').focus();}};
  items.onclick=e=>{const b=e.target.closest('[data-id]');if(b)ctx.go('inbox',b.dataset.id);};
  el.querySelector('input').oninput=e=>{query=e.target.value;renderRows();};

  function renderDetail(r) {
    let lang='원문', composing=Object.hasOwn(drafts,r.id)&&statusOf(r)!=='회신 완료';
    let confirming=false;
    function paint(){
      const state=statusOf(r),done=state==='회신 완료';
      el.innerHTML='<section class="ib ib-detail"><button class="ib-back" type="button" data-back>'+ico('back')+'문의함</button><div class="ib-heading">'+pill(state)+'<h1>'+r.subject+'</h1></div><div class="ib-layout"><article class="ib-panel ib-letter"><div class="ib-sender"><span class="ib-monogram">'+r.company.slice(0,1)+'</span><div><strong>'+r.name+'</strong><small>'+r.company+' · '+r.sender+'</small></div><time>'+r.date.replaceAll('-','.')+'<br>'+r.time+'</time></div><div class="ib-section"><div class="ib-languages">'+['원문','한국어 번역'].map(x=>'<button data-lang="'+x+'" aria-pressed="'+(x===lang)+'">'+x+'</button>').join('')+'</div><p class="ib-body" lang="'+(lang==='원문'?langTag[r.language]:'ko')+'">'+noQuote(lang==='원문'?r.original:r.translation)+'</p></div><div class="ib-reply">'+(done?'<div class="ib-subheading">'+ico('check')+'<h2>보낸 회신</h2></div><p class="ib-body" lang="'+langTag[r.language]+'">'+noQuote(sent[r.id]||r.reply)+'</p>':composing?'<div class="ib-subheading">'+ico('spark')+'<h2>회신 초안</h2></div><label class="ib-textlabel" for="ib-reply">받는 사람　'+r.name+' &lt;'+r.sender+'&gt;</label><textarea id="ib-reply" rows="6" lang="'+langTag[r.language]+'">'+noQuote(drafts[r.id]??r.reply)+'</textarea>'+(confirming?'<div class="ib-confirm"><strong>회신을 승인할까요?</strong><p>시안에서는 발송 결과만 기록됩니다.</p><div class="ib-actions"><button class="btn" data-cancel>취소</button><button class="btn primary" data-send>승인 후 발송</button></div></div>':'<div class="ib-actions"><button class="btn primary" data-review '+(!(drafts[r.id]??r.reply).trim()?'disabled':'')+'>'+ico('send')+'발송 검토</button></div>'):'<button class="btn primary" data-compose>'+ico('spark')+'회신 초안 생성</button>')+'</div></article><aside class="ib-side"><div class="ib-panel ib-summary"><div class="ib-subheading">'+ico('spark')+'<h2>AI 요약</h2></div><p>'+r.summary+'</p></div><div class="ib-panel ib-meta"><h2>문의 정보</h2><dl><div><dt>문의 유형</dt><dd>'+r.type+'</dd></div><div><dt>원문 언어</dt><dd>'+r.language+'</dd></div><div><dt><label for="ib-owner">담당자</label></dt><dd><select id="ib-owner">'+owners.map(n=>'<option '+(n===ownerOf(r)?'selected':'')+'>'+n+'</option>').join('')+'</select></dd></div></dl></div></aside></div></section>';
      const on=(s,fn)=>{const b=el.querySelector(s);if(b)b.onclick=fn;};
      on('[data-back]',()=>ctx.go('inbox'));
      el.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;paint();el.querySelector('[data-lang][aria-pressed="true"]').focus();});
      el.querySelector('#ib-owner').onchange=e=>{ownerById[r.id]=e.target.value;ctx.save('inbox-owner',ownerById);ctx.toast('담당자를 변경했습니다.');};
      on('[data-compose]',()=>{composing=true;drafts[r.id]=r.reply;ctx.save('inbox-drafts',drafts);saveStatus(r.id,'검토 중');paint();el.querySelector('textarea').focus();});
      const area=el.querySelector('textarea');
      if(area)area.oninput=e=>{drafts[r.id]=e.target.value;ctx.save('inbox-drafts',drafts);if(confirming){confirming=false;paint();const n=el.querySelector('textarea');n.focus();n.setSelectionRange(n.value.length,n.value.length);}else{const b=el.querySelector('[data-review]');if(b)b.disabled=!e.target.value.trim();}};
      on('[data-review]',()=>{if(!area.value.trim())return;confirming=true;paint();el.querySelector('[data-send]').focus();});
      on('[data-cancel]',()=>{confirming=false;paint();el.querySelector('[data-review]').focus();});
      on('[data-send]',()=>{const content=area.value.trim();if(!content)return;sent[r.id]=content;ctx.save('inbox-sent',sent);delete drafts[r.id];ctx.save('inbox-drafts',drafts);saveStatus(r.id,'회신 완료');confirming=false;paint();ctx.toast('회신 완료로 기록했습니다.');});
    }
    paint();
  }
}
