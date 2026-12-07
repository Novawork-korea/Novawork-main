const markets = [
  ['일본','일본어','JP','도쿄', ['Aoi Travel Studio','Kumo Journeys','Hana Crossing','Nagi Tour Partners','Kiri Travel House','Koyo Route','Tsubaki Travel Desk','Mizuki Holidays']],
  ['대만','중국어','TW','타이베이',['Dayleaf Travel','Lumi Harbor Travel','Tideway Journeys','Lian Tour Studio','Jade Kite Travel','Formosa Lane','Lotus Hill Tours','Yun Travel House']],
  ['싱가포르','영어','SG','싱가포르',['Meridian Travel Co.','Fernway Holidays','Coral Finch Travel','Juniper Trails','Amber Coast Travel','Harborlight Journeys','Vista Spring Tours','Luma Travel Studio']],
  ['미국','영어','US','로스앤젤레스',['Maple Bend Travel','Northcape Routes','Ember Road Travel','Alpine Letter Tours','Larkspur Journeys','Pine Ridge Travel','Westward Tour Co.','Clearwater Studio']],
  ['프랑스','영어','FR','파리',['Atelier Azur','Maison des Sentiers','Voyages Aveline','Clair Matin Tours','Ligne Marine','Horizon Lilas','Aube Voyage','Maison Rive']],
  ['태국','영어','TH','방콕',['Lantern Leaf Travel','Mali Holidays','Sabai Route','River Fern Tours','Lotus Bay Journeys','Morning Palm Travel','Tala Tour House','Orchid Path Travel']]
];
const contacts = [['Yui Mori','Ren Kato','Aki Sato'],['Jia Lin','Wei Chen','An Yu'],['Avery Tan','Kai Lim','Lena Ong'],['Alex Morgan','Sam Park','Jamie Reed'],['Camille Blanc','Noa Martin','Lou Morel'],['Nara Suri','Mali Kiet','Arun Tan']];
const topics = ['봄철 단체 일정 및 숙박 자료 요청','지역 축제 자료와 홍보 이미지 전달','신규 상품 기획을 위한 교통편 문의','현지 팸투어 참가 일정 협의'];
export const partners = Array.from({length:48},(_,i)=>{
  const m=i%6, j=Math.floor(i/6), [country,language,code,city,names]=markets[m], name=names[j];
  const consent=i%11===6?'철회':i%5===1?'대기':'동의';
  const date='2026-12-'+String(7-Math.floor(i/8)).padStart(2,'0');
  return {id:'pt-'+String(1001+i),name,country,language,code,city,contact:contacts[m][j%3],email:'partner.'+(1001+i)+'@example.com',consent,
    logs:[{date,type:'이메일',note:topics[i%4]}],
    events:[{date:'2026-11-'+String(25-i%18).padStart(2,'0'),status:consent,note:consent==='대기'?'동의 요청 기록':consent==='철회'?'수신 거부 접수':'등록 화면에서 동의'}]};
});
const nowDate=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const statusName=s=>s==='동의'?'수신 동의':s==='철회'?'수신 거부':'동의 대기';
const cls=s=>s==='동의'?'ok':s==='대기'?'wait':'off';
const words={
  '한국어':['뉴스레터 수신 동의','관광 소식과 여행업계 행사 안내를 이메일로 받겠습니다.','수신 동의 등록','파트너'],
  '영어':['Newsletter subscription','I agree to receive tourism news and trade event updates by email.','Confirm subscription','Partner'],
  '일본어':['ニュースレター配信登録','観光ニュースと旅行業界向けイベントの案内をメールで受け取ることに同意します。','配信登録する','パートナー'],
  '중국어':['訂閱電子報','我同意以電子郵件接收旅遊資訊及同業活動通知。','確認訂閱','合作夥伴']
};
function renderDirectory(el,ctx,consentView){
  const e=ctx.esc;
  let list=ctx.store('partners',partners);
  let q='',country='',status='',page=1;
  const limit=8, options=(arr,current)=>arr.map(v=>'<option '+(v===current?'selected':'')+' value="'+e(v)+'">'+e(v)+'</option>').join('');
  function persist(){ctx.save('partners',list);}
  const record=id=>list.find(p=>p.id===id);
  const chip=p=>'<span class="pd-chip '+cls(p.consent)+'">'+statusName(p.consent)+'</span>';
  const countryCodes=Object.fromEntries(markets.map(m=>[m[0],m[2]]));
  function identity(p){return '<span class="pd-name">'+e(p.name)+'</span><span class="pd-muted">'+e(p.email)+'</span>';}
  let groups=ctx.store('partner-groups',[]);
  let activeGroup='';
  function draw(){
    el.innerHTML='<section class="pd-page"><header class="page-head pd-head"><div><h1>'+(consentView?'수신 동의':'파트너 관리')+'</h1></div>'+
      (consentView?'':'<button class="btn primary" data-action="add"><span aria-hidden="true">＋</span> 파트너 등록</button>')+'</header>'+
      (consentView?'<div class="pd-summary">'+['동의','대기','철회'].map(s=>'<button class="'+(status===s?'active':'')+'" data-status="'+s+'"><span>'+statusName(s)+'</span><strong>'+list.filter(p=>p.consent===s).length+'<small>곳</small></strong></button>').join('')+'</div>':'')+
      '<section class="card pd-card"><div class="pd-toolbar"><div class="pd-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input data-search type="search" aria-label="파트너 검색" placeholder="여행사·담당자·이메일 검색" value="'+e(q)+'"></div>'+
      '<select data-country aria-label="국가 필터"><option value="">모든 국가</option>'+options([...new Set(list.map(x=>x.country))].sort(),country)+'</select><select data-consent aria-label="수신 동의 필터"><option value="">모든 수신 상태</option>'+['동의','대기','철회'].map(s=>'<option value="'+s+'" '+(status===s?'selected':'')+'>'+statusName(s)+'</option>').join('')+'</select></div>'+
      (!consentView?'<div class="pd-groupbar"><button class="pd-group '+(!activeGroup?'active':'')+'" data-group="">전체</button>'+groups.map(g=>'<button data-group="'+e(g.id)+'" class="pd-group '+(g.id===activeGroup?'active':'')+'">'+e(g.name)+'</button>').join('')+'<button class="pd-save-group" data-action="group">＋ 그룹 저장</button></div>':'')+
      '<div data-results></div></section><dialog class="pd-dialog" aria-labelledby="pd-title"></dialog></section>';
    results();
    el.querySelector('[data-search]').oninput=ev=>{q=ev.currentTarget.value;page=1;clearGroup();results()};
    el.querySelector('[data-country]').onchange=ev=>{country=ev.currentTarget.value;page=1;activeGroup='';draw()};
    el.querySelector('[data-consent]').onchange=ev=>{status=ev.currentTarget.value;page=1;activeGroup='';draw()};
    el.querySelectorAll('[data-status]').forEach(b=>b.onclick=()=>{status=status===b.dataset.status?'':b.dataset.status;page=1;draw()});
    el.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>{let g=groups.find(x=>x.id===b.dataset.group);activeGroup=g?.id||'';q=g?.q||'';country=g?.country||'';status=g?.status||'';page=1;draw()});
    const add=el.querySelector('[data-action="add"]');if(add)add.onclick=()=>showAdd();
    const group=el.querySelector('[data-action="group"]');if(group)group.onclick=()=>showGroup();
  }
  function clearGroup(){activeGroup='';el.querySelectorAll('[data-group]').forEach(b=>b.classList.toggle('active',!b.dataset.group));}
  function results(){
    const term=q.trim().toLowerCase();
    let filtered=list.filter(p=>(!country||country===p.country)&&(!status||status===p.consent)&&(!term||[p.name,p.contact,p.email,p.country,p.city].filter(Boolean).some(x=>String(x).toLowerCase().includes(term))));
    let pages=Math.max(1,Math.ceil(filtered.length/limit));
    page=Math.min(page,pages);
    const shown=filtered.slice((page-1)*limit,page*limit);
    el.querySelector('[data-results]').innerHTML='<div class="pd-table-wrap"><table class="pd-table"><thead><tr><th>여행사</th><th>국가</th><th>'+(consentView?'언어':'담당자')+'</th><th>수신 상태</th><th>'+(consentView?'최근 기록':'최근 상담')+'</th></tr></thead><tbody>'+shown.map(p=>{
      const date=(consentView?p.events:p.logs)?.[0]?.date||'—';
      return '<tr data-row="'+e(p.id)+'"><td><button type="button" class="pd-opener" data-open="'+e(p.id)+'">'+identity(p)+'</button></td><td>'+e(p.country)+'</td><td>'+e(consentView?p.language:(p.contact||'—'))+'</td><td>'+chip(p)+'</td><td class="pd-date">'+e(date.replaceAll('-','.'))+'</td></tr>';
    }).join('')+'</tbody></table></div>'+(!shown.length?'<p class="pd-empty">검색 결과가 없습니다.</p>':'')+
      '<div class="pd-foot"><span>총 '+filtered.length+'곳</span><div><button aria-label="이전 페이지" data-page="-1" '+(page===1?'disabled':'')+'>‹</button><span>'+page+' / '+pages+'</span><button aria-label="다음 페이지" data-page="1" '+(page>=pages?'disabled':'')+'>›</button></div></div>';
    el.querySelectorAll('[data-row]').forEach(tr=>tr.onclick=()=>showDetail(record(tr.dataset.row)));
    el.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.page);results()});
  }
  function modal(title,body,handlers={}){
    const d=el.querySelector('dialog');
    d.innerHTML='<div class="pd-modal-top"><h2 id="pd-title">'+title+'</h2><button class="pd-close" aria-label="닫기" data-close>×</button></div>'+body;
    const close=()=>d.close();
    d.querySelector('[data-close]').onclick=close; d.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=close);
    d.onclick=ev=>{if(ev.target===d)close()};
    for(const [selector,fn] of Object.entries(handlers)){const node=d.querySelector(selector);if(node)node.onclick=fn;}
    if(!d.open)d.showModal();
    d.scrollTop=0;
    return d;
  }
  function complete(message){const d=el.querySelector('dialog');if(d.open)d.close();draw();ctx.toast(message);}
  function detailInfo(p){return '<dl class="pd-details">'+[['국가·언어',[p.country,p.language].join(' · ')],['담당자',p.contact||'—'],['연락처',p.email],['수신 상태',statusName(p.consent)]].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl>';}
  function showDetail(p){
    let entries=consentView?(p.events||[]):(p.logs||[]);
    const body=detailInfo(p)+'<section class="pd-section"><h3>'+(consentView?'동의 기록':'상담 이력')+'</h3>'+
      (entries.length?'<ol class="pd-history">'+entries.map(x=>'<li><time>'+e(x.date)+'</time><div><b>'+e(consentView?statusName(x.status):x.type)+'</b><p>'+e(x.note)+'</p></div></li>').join('')+'</ol>':'<p class="pd-muted">'+(consentView?'등록된 기록이 없습니다.':'등록된 상담이 없습니다.')+'</p>')+'</section><div class="pd-actions">'+
      (consentView?(p.consent==='동의'?'<button class="btn" data-withdraw>수신 거부 기록</button>':'<button class="btn" data-request>동의 요청</button><button class="btn primary" data-register>등록 화면</button>'):'<button class="btn primary" data-log>상담 추가</button>')+'</div>';
    modal(e(p.name),body,{'[data-log]':()=>showLog(p),'[data-register]':()=>register(p),'[data-request]':()=>changeStatus(p,'대기'),'[data-withdraw]':()=>changeStatus(p,'철회')});
  }
  function showGroup(){
    const d=modal('발송 그룹 저장','<form class="pd-form"><p class="pd-caption">'+e([country||'모든 국가',status?statusName(status):'모든 수신 상태',q].filter(Boolean).join(' · '))+'</p><label>그룹명<input name="name" required maxlength="35" autocomplete="off" placeholder="예: 일본 협력사"></label><div class="pd-actions"><button type="button" class="btn" data-cancel>취소</button><button class="btn primary">저장</button></div></form>');
    const form=d.querySelector('form');form.onsubmit=ev=>{ev.preventDefault();let name=form.elements.name.value.trim();if(!name||groups.some(g=>g.name===name)){ctx.toast('다른 그룹명을 입력해 주세요.');return;}activeGroup='g'+Date.now();groups.push({id:activeGroup,name,q,country,status});ctx.save('partner-groups',groups);complete('발송 그룹을 저장했습니다.');};
  }
  function showAdd(){
    const d=modal('파트너 등록','<form class="pd-form"><label>여행사명<input required maxlength="80" name="name" autocomplete="off"></label><label>담당자<input name="contact" maxlength="50"></label><label>이메일<input type="email" required name="email" maxlength="130"></label><div class="pd-form-grid"><label>국가<select name="country">'+options(markets.map(x=>x[0]),'일본')+'</select></label><label>연락 언어<select name="lang">'+options(['영어','일본어','중국어'],'일본어')+'</select></label></div><div class="pd-actions"><button type="button" class="btn" data-cancel>취소</button><button class="btn primary">등록</button></div></form>');
    const f=d.querySelector('form');f.elements.country.onchange=()=>{f.elements.lang.value=markets.find(m=>m[0]===f.elements.country.value)[1]};
    f.onsubmit=ev=>{ev.preventDefault();const v=new FormData(f);const name=v.get('name').trim(), email=v.get('email').trim();
      if(!name){ctx.toast('여행사명을 입력해 주세요.');return;}if(list.some(p=>p.email.toLowerCase()===email.toLowerCase())){ctx.toast('이미 등록된 이메일입니다.');return;}
      list.unshift({id:'pt-'+Date.now(),name,email,contact:v.get('contact').trim(),country:v.get('country'),code:countryCodes[v.get('country')],language:v.get('lang'),consent:'대기',logs:[],events:[]});persist();q='';country='';status='';page=1;activeGroup='';complete('파트너를 등록했습니다.');
    };
  }
  function showLog(p){
    const d=modal('상담 추가','<form class="pd-form"><p class="pd-caption">'+e(p.name)+'</p><label>상담 경로<select name="type">'+options(['이메일','전화','미팅'],'이메일')+'</select></label><label>상담 내용<textarea name="note" required maxlength="1500" rows="5"></textarea></label><div class="pd-actions"><button type="button" class="btn" data-cancel>취소</button><button class="btn primary">저장</button></div></form>');
    const f=d.querySelector('form');f.onsubmit=ev=>{ev.preventDefault();let note=f.elements.note.value.trim();if(!note)return; p.logs=[{date:nowDate(),type:f.elements.type.value,note},...(p.logs||[])];persist();complete('상담을 저장했습니다.');showDetail(record(p.id))};
  }
  function update(p,target,note){p.consent=target;p.events=[{date:nowDate(),status:target,note},...(p.events||[])];persist();}
  function changeStatus(p,target){
    const request=target==='대기';
    const d=modal(request?'수신 동의 요청':'수신 거부 기록','<p class="pd-confirm">'+e(p.email)+'</p><p class="pd-caption">'+(request?'시안에서는 요청 기록만 저장합니다.':'이 여행사를 뉴스레터 수신 대상에서 제외합니다.')+'</p><div class="pd-actions"><button class="btn" data-cancel>취소</button><button class="btn primary" data-confirm>'+(request?'요청 기록':'수신 거부 반영')+'</button></div>');
    d.querySelector('[data-confirm]').onclick=()=>{update(p,target,request?'담당자 동의 요청 기록':'파트너 수신 거부 접수');complete(request?'동의 요청을 기록했습니다.':'수신 거부를 반영했습니다.');};
  }
  function register(p,lang=p.language){
    const w=words[lang]||words['영어'];
    const d=modal(w[0],'<form class="pd-form"><select aria-label="화면 언어" name="lang">'+options(Object.keys(words),lang)+'</select><p class="pd-caption">'+e(p.name)+'<br>'+e(p.email)+'</p><label class="pd-check"><input name="agree" type="checkbox" required>'+w[1]+'</label><div class="pd-actions"><button class="btn primary">'+w[2]+'</button></div></form>');
    const f=d.querySelector('form');f.elements.lang.onchange=()=>register(p,f.elements.lang.value);f.onsubmit=ev=>{ev.preventDefault();update(p,'동의',lang+' 등록 화면에서 수신 동의');complete('수신 동의를 등록했습니다.');};
  }
  draw();
  const initial=record(String(ctx.param||''));if(initial)showDetail(initial);
}
export const renderPartners=(el,ctx)=>renderDirectory(el,ctx,false);
export const renderConsent=(el,ctx)=>renderDirectory(el,ctx,true);
