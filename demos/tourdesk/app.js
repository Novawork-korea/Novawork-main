import { renderInbox, inquiries } from './inbox.js';
import { renderPartners, renderConsent, partners } from './partners.js';
import { renderNews, campaigns } from './news.js';

const paths = {
 home:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
 partners:'<circle cx="9" cy="8" r="3"/><path d="M2.5 20v-2a6.5 6.5 0 0 1 13 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3.5 5"/>',
 inbox:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
 news:'<path d="m3 10 18-7-6 18-4-7-8-4Zm8 4 10-11"/>',
 consent:'<path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m8.5 12 2.3 2.3 4.8-5"/>',
 ops:'<path d="m3 8 4-4h14v14l-4 3H3V8Z"/><path d="M7 9h10M7 14h7"/>',
 org:'<path d="M4 21h16M6 21V5h10v16M16 10h3v11M9 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 right:'<path d="m9 6 6 6-6 6"/>', plus:'<path d="M12 5v14m-7-7h14"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
};
const icon=(name,size=18)=>'<svg viewBox="0 0 24 24" width="'+size+'" height="'+size+'" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||paths.check)+'</svg>';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const memory={};
function store(key,fallback){try{const raw=localStorage.getItem('td-v1/'+key);if(raw!==null)return JSON.parse(raw)}catch{}return structuredClone(memory[key]??fallback)}
function save(key,val){memory[key]=structuredClone(val);try{localStorage.setItem('td-v1/'+key,JSON.stringify(val))}catch{}}
let toastTimer;
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('on'),2600)}
const routes={dashboard:['대시보드','home'],partners:['파트너 관리','partners'],inbox:['문의함','inbox'],news:['뉴스레터','news'],consent:['수신 동의','consent'],ops:['운영 현황','ops']};
const nav=document.querySelector('#nav'), app=document.querySelector('#content');
nav.innerHTML=Object.entries(routes).map(([k,[name,ic]],i)=>(i===0?'<span class="nav-label">워크스페이스</span>':i===5?'<span class="nav-label seg">시스템</span>':'')+'<a class="nav-entry" href="#'+k+'" data-route="'+k+'">'+icon(ic,19)+name+'</a>').join('');
document.querySelector('#orgIcon').innerHTML=icon('org',20);
document.querySelector('#menu').innerHTML=icon('menu',21);
const setMenu=open=>{document.body.classList.toggle('menu-open',open);document.querySelector('#scrim').hidden=!open;document.querySelector('#menu').setAttribute('aria-expanded',String(open));if(open)nav.querySelector('[aria-current]')?.focus()};
document.querySelector('#menu').onclick=()=>setMenu(!document.body.classList.contains('menu-open'));
document.querySelector('#scrim').onclick=()=>setMenu(false);
nav.addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open')){setMenu(false);document.querySelector('#menu').focus()}});
function go(route,param=''){if(!routes[route])return;const hash='#'+route+(param?'/'+encodeURIComponent(param):'');if(location.hash===hash)render();else location.hash=hash}
const stateOf=x=>store('inbox-status',{})[x.id]||x.status;
const tag=s=>'<span class="dash-tag '+(s==='신규'?'new':s==='검토 중'?'review':'')+'">'+esc(s)+'</span>';
function chart(el,days){
 const end=Date.UTC(2026,11,7), daily=[];
 for(let i=days-1;i>=0;i--){const date=new Date(end-i*86400000).toISOString().slice(0,10);const rows=inquiries.filter(x=>x.date===date);daily.push({date,count:rows.length,done:rows.filter(x=>stateOf(x)==='회신 완료').length})}
 const pts=days===7?daily:Array.from({length:6},(_,i)=>{const batch=daily.slice(i*5,(i+1)*5);return {date:batch.at(-1).date,count:batch.reduce((s,p)=>s+p.count,0),done:batch.reduce((s,p)=>s+p.done,0)}});
 const w=520,h=154,l=24,r=11,t=12,b=129,peak=Math.max(4,...pts.map(x=>x.count)),max=Math.ceil(peak/2)*2;
 function xy(i,v){return [l+(w-l-r)*i/(pts.length-1),b-(b-t)*v/max]}
 function curve(key){return pts.map((p,i)=>{const [x,y]=xy(i,p[key]);if(!i)return 'M '+x+' '+y;const [lx,ly]=xy(i-1,pts[i-1][key]);const m=(x+lx)/2;return ' C '+m+' '+ly+' '+m+' '+y+' '+x+' '+y}).join('')}
 const g=[0,max/2,max].map(v=>{const y=xy(0,v)[1];return '<path d="M '+l+' '+y+' H '+(w-r)+'" stroke="#e1e5dd" stroke-dasharray="3 4"/><text x="8" y="'+(y+4)+'" fill="#727d72" font-size="11" text-anchor="middle">'+v+'</text>'}).join('');
 const dots=pts.map((p,i)=>{const [x,y]=xy(i,p.count);return '<text x="'+x+'" y="150" fill="#687467" font-size="11" text-anchor="middle">'+p.date.slice(5).replace('-','.')+'</text><circle cx="'+x+'" cy="'+y+'" r="3.8" fill="#cf5138" stroke="white" stroke-width="1.6"/><rect data-point="'+i+'" x="'+(x-11)+'" y="2" height="129" width="22" fill="transparent" tabindex="0" role="img" aria-label="'+p.date+' 접수 '+p.count+'건, 회신 완료 '+p.done+'건"/>'}).join('');
 const main=curve('count'),closed=curve('done');
 el.innerHTML='<svg role="group" aria-label="기간별 문의 접수 및 회신 완료 건수" class="plot" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><defs><linearGradient id="wash" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#f17d5c" stop-opacity=".25"/><stop offset="100%" stop-color="#f17d5c" stop-opacity=".03"/></linearGradient></defs>'+g+'<path d="'+main+' L '+(w-r)+' '+b+' H '+l+' Z" fill="url(#wash)"/><path d="'+closed+'" stroke="#7d9585" stroke-width="2.1" fill="none" stroke-dasharray="4 3"/><path d="'+main+'" stroke="#cb4b31" stroke-width="2.7" fill="none"/>'+dots+'</svg><div class="chart-tip"></div>';
 const tip=el.querySelector('.chart-tip');el.querySelectorAll('[data-point]').forEach(node=>{const show=()=>{const p=pts[+node.dataset.point];tip.textContent=p.date.slice(5).replace('-','.')+(days===30?'까지 5일':'')+' · 접수 '+p.count+' · 회신 '+p.done;tip.style.display='block'};node.onfocus=node.onpointerenter=show;node.onblur=node.onpointerleave=()=>tip.style.display='none'});
}
function dash(ctx){
 const contacts=store('partners',partners),letters=store('campaigns',campaigns),queue=letters.filter(x=>x.status==='예약').sort((a,b)=>a.date.localeCompare(b.date));const pending=inquiries.filter(x=>stateOf(x)!=='회신 완료').length,granted=contacts.filter(x=>x.consent==='동의').length;
 const cards=[['등록 파트너',contacts.length,'곳','partners','partners','','전체 거래처'],['미회신 문의',pending,'건','inbox','inbox','pending','확인 필요'],['예약 뉴스레터',queue.length,'건','calendar','news','','발송 예정'],['수신 동의율',contacts.length?Math.round(100*granted/contacts.length):0,'%','consent','consent','','동의 '+granted+'곳']];
 app.innerHTML='<div class="page-head dash-top"><div><h1>업무 대시보드</h1><p class="dash-date">2026년 12월 7일 월요일</p></div><button class="btn primary" data-new>'+icon('plus',17)+'뉴스레터 작성</button></div><section class="metrics" aria-label="주요 지표">'+cards.map(([label,n,unit,ic,route,param,detail],i)=>'<button class="metric '+(i===1?'needs':'')+'" data-link="'+route+'" data-param="'+param+'"><span class="metric-top"><span>'+label+'</span><span class="metric-icon">'+icon(ic,17)+'</span></span><span class="metric-bottom"><span><strong class="metric-num">'+n+'</strong><small class="metric-unit">'+unit+'</small></span><span class="metanote">'+detail+'</span></span></button>').join('')+'</section><div class="dash-grid"><section class="card chart-card"><div class="boxhead"><h2>문의 처리 현황</h2><div class="segmented" aria-label="조회 기간"><button data-days="7" aria-pressed="true">7일</button><button data-days="30" aria-pressed="false">30일</button></div></div><div class="legend"><span><i class="keyline"></i>접수</span><span><i class="keyline moss"></i>회신 완료</span></div><div class="chart-wrap"></div></section><section class="card sched-card"><div class="boxhead"><h2>발송 일정</h2><a class="more" href="#news">전체 보기 '+icon('right',13)+'</a></div><div class="schedule-list">'+(queue.slice(0,3).map(x=>'<button class="schedule-row" data-link="news" data-param="'+esc(x.id)+'"><span class="date-block"><small>'+Number(x.date.slice(5,7))+'월</small><b>'+Number(x.date.slice(8))+'</b></span><span class="sch-info"><b>'+esc(x.title)+'</b><small>'+esc(x.time||'10:00')+' · '+esc(x.recipients)+'명</small></span><span class="sch-arrow">'+icon('right',14)+'</span></button>').join('')||'<p class="overview-empty">예약된 발송이 없습니다.</p>')+'</div></section></div><section class="card recent-card"><div class="boxhead"><h2>최근 문의</h2><a class="more" href="#inbox">문의함 열기 '+icon('right',13)+'</a></div><div class="table-scroll"><table class="recent-table"><thead><tr><th>문의 제목</th><th>파트너</th><th>상태</th><th>접수일</th></tr></thead><tbody>'+inquiries.slice(0,5).map(x=>'<tr class="recent-row" data-link="inbox" data-param="'+esc(x.id)+'"><td><a class="subject" href="#inbox/'+encodeURIComponent(x.id)+'">'+esc(x.subject)+'</a></td><td>'+esc(x.company)+'</td><td>'+tag(stateOf(x))+'</td><td>'+esc(x.date.slice(5).replace('-','.'))+'</td></tr>').join('')+'</tbody></table></div></section>';
 app.querySelector('[data-new]').onclick=()=>go('news','new');
 app.querySelectorAll('[data-link]').forEach(x=>x.onclick=e=>{if(!e.target.closest('a'))go(x.dataset.link,x.dataset.param)});
 app.querySelectorAll('[data-days]').forEach(x=>x.onclick=()=>{app.querySelectorAll('[data-days]').forEach(y=>y.setAttribute('aria-pressed',String(x===y)));chart(app.querySelector('.chart-wrap'),+x.dataset.days)});
 chart(app.querySelector('.chart-wrap'),7);
}
function ops(){
 const systems=[['서버','운영용 미니PC 1대'],['접속 인증','직원 계정 · 2단계 인증'],['백업','매일 02:00 · 암호화 백업'],['복원 점검','분기 1회']];
 const rows=[['12.07 10:45','마케팅팀','회신 초안 확인'],['12.07 09:12','마케팅팀','직원 로그인'],['12.07 02:03','시스템','자동 백업 완료']];
 app.innerHTML='<div class="page-head"><h1>운영 현황</h1></div><section class="card ops-card"><h2>운영 설정</h2><dl>'+systems.map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')+'</dl></section><section class="card ops-card"><h2>운영 기록 <small>예시</small></h2><table><thead><tr><th>일시</th><th>사용자</th><th>작업</th></tr></thead><tbody>'+rows.map(v=>'<tr>'+v.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></section>';
}
function render(){
 const [name,encoded='']=location.hash.slice(1).split('/');const route=Object.hasOwn(routes,name)?name:'dashboard';let param='';try{param=decodeURIComponent(encoded)}catch{}
 const ctx={go,param,icon,esc,store,save,toast};document.querySelector('#breadcrumb').textContent=routes[route][0];document.title=routes[route][0]+' · Tourdesk';
 nav.querySelectorAll('a').forEach(a=>{const active=a.dataset.route===route;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});setMenu(false);
 app.replaceChildren();const fn={inbox:renderInbox,news:renderNews,partners:renderPartners,consent:renderConsent}[route];if(fn)fn(app,ctx);else if(route==='ops')ops();else dash(ctx);
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',render);render();
