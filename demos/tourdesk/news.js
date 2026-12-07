import { partners } from './partners.js';

const languages = ['한국어', '영어', '일본어', '중국어'];
const languageTags = { '한국어': 'ko', '영어': 'en', '일본어': 'ja', '중국어':'zh' };
const templateLibrary = {
  winter: [
    ['겨울 로컬 여행 큐레이션', '이번 겨울 파트너사에 소개할 지역 여행 코스를 모았습니다.\n\n오전에는 골목 해설 투어를, 오후에는 지역 공방과 전통시장 방문을 추천합니다. 방문 인원과 희망 날짜를 회신해 주시면 단체 일정에 맞춰 안내드리겠습니다.'],
    ['Winter local travel collection', 'Explore our selection of local experiences for the winter season.\n\nPair a guided neighborhood walk with an afternoon at local craft studios and markets. Reply with your group size and preferred dates for a tailored itinerary.'],
    ['冬のローカル旅行特集', '冬の旅行商品づくりに役立つ地域体験をご紹介します。\n\n午前はガイド付きの街歩き、午後は工房と市場を巡るコースがおすすめです。人数とご希望の日程を返信いただければ、団体向けのプランをご案内します。']
  ],
  fam: [
    ['해외 파트너 팸투어 참가 안내', '해외 여행사 파트너를 대상으로 지역 관광 프로그램 답사를 준비하고 있습니다.\n\n주요 방문지와 운영 일정을 확인한 뒤, 참가 희망 인원 및 관심 분야를 회신해 주세요.'],
    ['Partner familiarization tour', 'We are preparing a familiarization tour for our overseas travel partners.\n\nPlease reply with your preferred destinations, group size and areas of interest. We will share the proposed itinerary with you.'],
    ['海外パートナー向けファムツアーのご案内', '海外の旅行会社を対象に、地域観光プログラムの視察を企画しています。\n\n参加をご希望の方は、人数と関心のある分野をご返信ください。行程の詳細をご案内します。']
  ],
  market: [
    ['관광 상담회 참가 안내', '파트너사를 위한 관광 상담회를 준비하고 있습니다.\n\n관심 상품과 미팅 희망 시간을 회신해 주시면 담당자가 상담 일정을 안내드립니다.'],
    ['Travel partner meeting', 'Our next travel partner meeting is in preparation.\n\nReply with the products you would like to discuss and a preferred time slot to arrange a meeting.'],
    ['観光商談会のご案内', 'パートナー企業向けの観光商談会を準備しています。\n\n関心のある商品やご希望の時間帯をご返信ください。担当者より商談日程をご案内します。']
  ]
};
templateLibrary.winter.push(['冬季本地旅游精选','为您推荐本季的当地旅游体验。\n\n上午可安排街区导览，下午参观当地工坊和传统市场。请回复团队人数和意向日期，我们将为您推荐合适的行程。']);
templateLibrary.fam.push(['海外合作伙伴考察团邀请','我们正在为海外旅行社筹备当地旅游项目考察活动。\n\n请回复参加人数和感兴趣的项目，稍后我们将与您确认详细行程。']);
templateLibrary.market.push(['旅游商务洽谈会邀请','我们正在筹备合作伙伴旅游商务洽谈会。\n\n请回复贵公司关注的旅游产品和方便会谈的时间，我们将为您安排洽谈日程。']);
const blankContent = () => Object.fromEntries(languages.map(lang => [lang, { subject: '', body: '' }]));
function contentFrom(template) {
  const rows = templateLibrary[template];
  return Object.fromEntries(languages.map((lang, i) => [lang, { subject: rows[i][0], body: rows[i][1] }]));
}
function seed(id, title, date, status, template, recipients, time, results, group='전체') {
  const content = contentFrom(template);
  content['한국어'].subject = title;
  return { id,title,date,status,language:'영·일·중',recipients,time,content,group,results };
}
export const campaigns = [
  seed('nl-winter','12월 겨울 로컬 여행 큐레이션','2026-12-10','예약','winter',partners.filter(p=>p.consent==='동의').length,'10:00'),
  seed('nl-fam','2027 해외 파트너 팸투어 참가 안내','2026-12-15','예약','fam',partners.filter(p=>p.consent==='동의' && p.language==='일본어').length,'14:00',null,'일본어'),
  seed('nl-expo','신년 관광 상담회 사전 안내','2026-12-07','초안','market',0,'10:00'),
  seed('nl-dec','12월 파트너 관광 소식','2026-12-03','발송 완료','winter',36,'10:00',{opens:22,bounces:1}),
  seed('nl-nov','하반기 해외 여행사 상담회','2026-11-26','발송 완료','market',34,'14:30',{opens:24,bounces:0}),
  seed('nl-autumn','11월 지역관광 팸투어 안내','2026-11-11','발송 완료','fam',32,'10:00',{opens:19,bounces:1})
];
const dateLabel = date => (date || '').replaceAll('-', '. ');
const inKorea = date => new Date(date.getTime() + 9 * 3600000).toISOString().slice(0,10);
const statuses = ['전체','예약','초안','발송 완료'];
const classFor = { '예약':'queued', '초안':'draft', '발송 완료':'sent' };
const temporal = n => [n.date || '', n.time || '00:00'].join('T');
const snapshot = value => JSON.parse(JSON.stringify(value));
const newLetter = () => ({
  id:'',title:'',date:inKorea(new Date(Date.now()+86400000)),time:'10:00',status:'초안',
  language:'영·일·중',recipients:0,content:blankContent(),group:'전체'
});
function currentAudience(ctx,group) {
  const named=ctx.store('partner-groups',[]).find(g=>g.name===group);
  return ctx.store('partners', partners).filter(p => {
    if(p.consent!=='동의') return false;
    if(!named) return group==='전체' || p.language===group;
    const search=[p.name,p.contact,p.email,p.country,p.city].join(' ').toLowerCase();
    return (!named.country || p.country===named.country) && (!named.status || p.consent===named.status) && search.includes((named.q||'').toLowerCase());
  });
}
function byDate(a,b) { return temporal(b).localeCompare(temporal(a)); }
function notify(ctx, text) { ctx.toast(text); }

export function renderNews(el,ctx) {
  const view = document.createElement('div');
  view.className='nl-view';
  el.replaceChildren(view);
  const all = () => ctx.store('campaigns', campaigns);
  const escape = ctx.esc;
  let tab='전체', query='';
  const selected = all().find(c=>c.id===ctx.param);
  if(ctx.param==='new') return editor(newLetter());
  if(selected) return detail(selected);
  list();

  function stateTag(state) {
    return '<span class="nl-status '+(classFor[state]||'draft')+'">'+escape(state)+'</span>';
  }
  function heading(text, back=false) {
    return (back ? '<button class="nl-back" data-action="back">‹ &nbsp;뉴스레터</button>' : '')+'<div class="page-head nl-page-head"><h1>'+escape(text)+'</h1></div>';
  }
  function listener(selector, event, callback) {
    const node = view.querySelector(selector);
    if(node) node.addEventListener(event, callback);
  }
  function upsert(next) {
    const data = all();
    const existing = data.findIndex(row=>row.id===next.id);
    if(existing===-1) data.unshift(next); else data[existing]=next;
    ctx.save('campaigns',data);
  }
  function list() {
    const data=all();
    view.innerHTML = '<div class="nl-heading">'+heading('뉴스레터')+'<button class="btn primary" data-action="new">＋ 뉴스레터 작성</button></div>'+
      '<section class="nl-panel"><div class="nl-controls"><div class="nl-tabs" aria-label="발송 상태">'+statuses.map(s=>'<button type="button" data-tab="'+s+'" aria-pressed="'+(tab===s)+'" class="'+(tab===s?'active':'')+'">'+s+' <span>'+(s==='전체'?data.length:data.filter(c=>c.status===s).length)+'</span></button>').join('')+'</div>'+
      '<input type="search" class="nl-search" placeholder="제목 검색" aria-label="뉴스레터 제목 검색" value="'+escape(query)+'"></div><div class="nl-list-area"></div></section>';
    listener('[data-action="new"]','click',()=>ctx.go('news','new'));
    view.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;list()});
    listener('.nl-search','input',e=>{query=e.target.value; rows()});
    rows();
    function rows() {
      const rows=data.filter(c=>(tab==='전체'||c.status===tab)&&c.title.toLowerCase().includes(query.trim().toLowerCase())).sort(byDate);
      view.querySelector('.nl-list-area').innerHTML='<div class="nl-row nl-th" aria-hidden="true"><span>뉴스레터</span><span>상태</span><span>수신자</span><span>일정</span></div>'+
      (rows.map(c=>'<button type="button" class="nl-row nl-item" data-item="'+escape(c.id)+'"><span class="nl-row-title"><strong>'+escape(c.title)+'</strong><small>'+escape(c.language)+'</small></span>'+stateTag(c.status)+'<span class="nl-num">'+Number(c.recipients||0).toLocaleString()+'명</span><span class="nl-row-date">'+dateLabel(escape(c.date))+'</span></button>').join('') || '<div class="nl-empty">해당하는 뉴스레터가 없습니다.</div>');
      view.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>ctx.go('news',b.dataset.item));
    }
  }

  function preview(c,lang) {
    const content=c.content?.[lang]||{subject:'',body:''};
    return '<article class="nl-sheet" lang="'+languageTags[lang]+'"><div class="nl-lettermark"><span></span> TOURISM LETTER</div><h3>'+escape(content.subject||'제목')+'</h3><div class="nl-letterbody">'+escape(content.body||'본문')+'</div><footer>'+({한국어:'관광재단 마케팅팀',영어:'Tourism Marketing Team',일본어:'観光財団マーケティングチーム',중국어:'旅游基金会市场营销团队'})[lang]+'</footer></article>';
  }
  function languageButtons(lang) {
    return '<div class="nl-languages" aria-label="언어 선택">'+languages.map(l=>'<button type="button" data-language="'+l+'" aria-pressed="'+(l===lang)+'" class="'+(l===lang?'selected':'')+'">'+l+'</button>').join('')+'</div>';
  }
  function detail(c) {
    let lang='한국어';
    function draw() {
      const when=c.status==='초안'?'작성일':c.status==='예약'?'예약 일시':'발송 일시';
      view.innerHTML=heading(c.title,true)+'<div class="nl-detail-grid"><section class="nl-panel nl-detail"><div class="nl-detail-title"><h2>발송 정보</h2>'+stateTag(c.status)+'</div><dl class="nl-dl"><dt>'+when+'</dt><dd>'+dateLabel(escape(c.date))+(c.status==='초안'?'':' '+escape(c.time||'10:00'))+'</dd><dt>수신 그룹</dt><dd>'+escape(c.group||'전체')+' · 수신 동의</dd><dt>수신자</dt><dd>'+Number(c.recipients||0).toLocaleString()+'명</dd></dl>'+
      (c.status==='발송 완료'?'<div class="nl-metrics"><div>열람<strong>'+Number(c.results?.opens||0)+'명</strong></div><div>반송<strong>'+Number(c.results?.bounces||0)+'건</strong></div></div>':'<div class="nl-actions"><button class="btn primary" data-action="edit">'+(c.status==='예약'?'예약 수정':'이어서 작성')+'</button>'+(c.status==='예약'?'<button class="btn" data-action="cancel">예약 취소</button>':'')+'</div>')+
      '</section><section class="nl-panel nl-preview"><div class="nl-preview-top"><h2>메일 미리보기</h2>'+languageButtons(lang)+'</div>'+preview(c,lang)+'</section></div>';
      listener('[data-action="back"]','click',()=>ctx.go('news'));
      listener('[data-action="edit"]','click',()=>editor(snapshot(c)));
      listener('[data-action="cancel"]','click',()=>{
        const updated={...c,status:'초안',date:inKorea(new Date())};
        upsert(updated); notify(ctx,'예약을 취소했습니다.'); detail(updated);
      });
      view.querySelectorAll('[data-language]').forEach(b=>b.onclick=()=>{lang=b.dataset.language;draw()});
    }
    draw();
  }
  function editor(c) {
    let lang='한국어';
    const originalStatus=c.status;
    const options=[...new Set(['전체', ...ctx.store('partners',partners).map(p=>p.language).filter(Boolean),...ctx.store('partner-groups',[]).map(g=>g.name),c.group])];
    function draw() {
      const copy=c.content[lang];
      view.innerHTML=heading(c.id?'뉴스레터 수정':'뉴스레터 작성',true)+
        '<div class="nl-compose"><form class="nl-panel nl-form" novalidate><div class="nl-form-head"><h2>메일 편집</h2>'+languageButtons(lang)+'</div>'+
        '<label>서식<select class="nl-field" name="template"><option value="">서식 선택</option><option value="winter">로컬 여행 소개</option><option value="fam">팸투어 초청</option><option value="market">관광 상담회</option></select></label>'+
        '<label>제목<input class="nl-field" name="subject" maxlength="140" value="'+escape(copy.subject)+'" placeholder="메일 제목"></label>'+
        '<label>본문<textarea class="nl-field" name="body" rows="7" maxlength="6500" placeholder="메일 본문">'+escape(copy.body)+'</textarea></label>'+
        '<label>수신 그룹<select class="nl-field" name="group">'+options.map(o=>'<option '+(c.group===o?'selected ':'')+'value="'+escape(o)+'">'+escape(o)+(o==='전체'?' 수신 동의자':' · 수신 동의')+'</option>').join('')+'</select></label>'+
        '<div class="nl-time"><label>예약 날짜<input class="nl-field" name="date" type="date" value="'+escape(c.date)+'"></label><label>시간 (한국)<input class="nl-field" name="time" type="time" value="'+escape(c.time)+'"></label></div>'+
        '<p class="nl-message" role="status"></p><div class="nl-actions"><button type="button" class="btn" data-action="draft">초안 저장</button><button type="button" class="btn primary" data-action="schedule">'+(originalStatus==='예약'?'예약 변경':'발송 예약')+'</button></div></form>'+
        '<section class="nl-panel nl-preview"><div class="nl-preview-top"><h2>메일 미리보기</h2><small>'+lang+'</small></div><div class="nl-live"></div></section></div>';
      const form=view.querySelector('form'); const f=form.elements;
      view.querySelector('.nl-live').innerHTML=preview(c,lang);
      const message = text=>view.querySelector('.nl-message').textContent=text;
      function sync() {
        c.content[lang]={subject:f.subject.value,body:f.body.value};c.group=f.group.value;
        c.date=f.date.value;c.time=f.time.value;
        view.querySelector('.nl-live').innerHTML=preview(c,lang);
        message('');
      }
      form.oninput=sync;
      form.onsubmit=e=>e.preventDefault();
      listener('[data-action="back"]','click',()=>ctx.go('news'));
      view.querySelectorAll('[data-language]').forEach(b=>b.onclick=()=>{sync();lang=b.dataset.language;draw()});
      f.template.onchange=()=>{if(!f.template.value)return; c.content=contentFrom(f.template.value);draw()};
      function persist(status) {
        sync();
        const versions=languages.filter(l=>c.content[l].subject.trim() && c.content[l].body.trim());
        if(!versions.length) { message('제목과 본문을 입력해 주세요.'); return; }
        const audience=currentAudience(ctx,c.group);
        if(status==='예약') {
          if(!audience.length) { message('선택한 그룹에 수신 동의자가 없습니다.');return; }
          const missingLang=audience.map(p=>languages.includes(p.language)?p.language:'한국어').find(l=>!versions.includes(l));
          if(missingLang) { message(missingLang+' 제목과 본문을 입력해 주세요.');return; }
          const timestamp=new Date(c.date+'T'+c.time+':00+09:00').getTime();
          if(!Number.isFinite(timestamp)||timestamp<=Date.now()) { message('예약 일시를 현재 이후로 지정해 주세요.');return; }
        }
        const next={...c,id:c.id||('nl-'+(globalThis.crypto?.randomUUID?.() || Date.now())),status,
          title:c.content[versions.includes('한국어')?'한국어':versions[0]].subject.trim(),language:versions.length===1?versions[0]:versions.length+'개 언어',
          recipients:audience.length,date:status==='초안'?inKorea(new Date()):c.date};
        upsert(next);notify(ctx,status==='예약'?'시안에 발송 일정을 저장했습니다.':'초안을 저장했습니다.');
        if(ctx.param===next.id) detail(next); else ctx.go('news',next.id);
      }
      listener('[data-action="draft"]','click',()=>persist('초안'));
      listener('[data-action="schedule"]','click',()=>persist('예약'));
    }
    draw();
  }
}
