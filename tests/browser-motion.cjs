// Native-engine regressions for the entry stall and page-specific motion.
// All external traffic is blocked. No real inquiry, login or customer write.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html', '.css':'text/css', '.js':'application/javascript', '.svg':'image/svg+xml', '.png':'image/png'};
const server = http.createServer((req,res)=>{
  if(req.url==='/__restore-control.html') {res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta charset="utf-8"><title>Native restoration control</title><div style="height:6000px">Static document without scripts</div>');}
  const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
const viewports=[[360,640],[390,844],[820,900],[1440,900],[1440,480],[820,360]];
let browser,checks=0;
const reloadCapabilities=[];
async function settleScroll(page) {
 await page.evaluate(()=>new Promise(resolve=>{let y=scrollY,stable=0;function tick(){const next=scrollY;stable=Math.abs(next-y)<.1?stable+1:0;y=next;if(stable>=4)resolve();else requestAnimationFrame(tick);}requestAnimationFrame(tick);}));
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 try {
  for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
   browser=await type.launch();
   for(const [width,height] of viewports){
    const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    await ctx.route('**/*',route=>route.request().url().startsWith(origin+'/')&&route.request().method()==='GET'?route.continue():route.abort());
    const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    // Calibrate the engine's reload behavior on a document with no application JS.
    // Headless WebKit can discard the native saved position even on this control.
    await page.goto(origin+'/__restore-control.html');
    await page.mouse.wheel(0,600);await page.waitForFunction(()=>scrollY>500);await settleScroll(page);
    const controlY=await page.evaluate(()=>scrollY);await page.reload();
    let nativeReloadRestores=true;
    try {await page.waitForFunction(y=>Math.abs(scrollY-y)<4,controlY,{timeout:1500});}catch(_){nativeReloadRestores=false;}
    reloadCapabilities.push({engine,width,height,nativeReloadRestores});
    console.log('NATIVE_RELOAD_CONTROL',engine,width,height,JSON.stringify({before:controlY,after:await page.evaluate(()=>scrollY),nativeReloadRestores}));

    // Sample real CSS motion, including when the device requests reduced motion.
    // Do not fast-forward animations or change their implementation in the tests.
    await page.addInitScript(()=>{
      window.__movingPanels=[];
      document.addEventListener('animationstart',e=>{
        const panel=e.target;
        if(!panel.matches('.exhibit .panel, #roleBoard .panel'))return;
        const start=getComputedStyle(panel).transform;
        panel.addEventListener('animationend',event=>{
          if(event.target===panel&&event.animationName===e.animationName&&
             start!==getComputedStyle(panel).transform) {
            window.__movingPanels.push(panel.closest('.caseStudy')?.id||
              (panel.classList.contains('staff')?'staff':'client'));
          }
        });
      });
    });
    await page.goto(origin+'/index.html');
    await page.waitForFunction(()=>document.querySelector('#order').dataset.sequenceReady==='true');
    const logo=page.locator('[data-nw-logo-intro] .nw-intro-piece');
    assert.equal(await logo.count(),17);
    const paths=await logo.evaluateAll(nodes=>nodes.map(p=>p.getAttribute('d')));
    const seq=page.locator('#order');
    const scrollToMid=async()=>{
      // Find the middle of the actual painted route, independent of the
      // height of the stage, label wrapping or its responsive lead-in.
      let [lo,hi]=await seq.evaluate(el=>{
        const rect=el.getBoundingClientRect();
        return [scrollY+rect.top-innerHeight,scrollY+rect.bottom];
      });
      for(let i=0;i<10;i++){
        const y=(lo+hi)/2;
        await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);
        await settleScroll(page);
        const t=await progress();
        if(Math.abs(.49-t)<.025)break;
        if(t<.49)lo=y;else hi=y;
      }
    };
    const active=async i=>page.waitForFunction(n=>document.querySelectorAll('#order .scene')[n].classList.contains('active'),i);
    const progress=()=>seq.evaluate(el=>Number(el.dataset.progress));
    const paint=()=>seq.locator('.route i').evaluate(el=>{
      const r=el.getBoundingClientRect();return innerWidth<=680?r.height:r.width;
    });
    assert.equal(await seq.locator('.scene').count(),3);
    assert.equal(await seq.locator('.scene.active').count(),1);
    const mode=await seq.locator('.stage').evaluate(el=>getComputedStyle(el).position);
    if(width<=680||height<700)assert.notEqual(mode,'sticky','no pin in mobile or short landscape');
    assert(!['fixed','sticky'].includes(await page.locator('.hero').evaluate(el=>getComputedStyle(el).position)));
    const heroY=await page.locator('.hero').evaluate(el=>el.getBoundingClientRect().top);
    await page.mouse.wheel(0,40);
    await page.waitForFunction(y=>document.querySelector('.hero').getBoundingClientRect().top<y-30,heroY);
    await settleScroll(page);
    if(mode==='sticky') {
      // The first visible phase must already exist when the stage becomes pinned.
      await seq.evaluate(el=>scrollTo({top:scrollY+el.getBoundingClientRect().top-document.querySelector('.site-header').offsetHeight,behavior:'instant'}));
      await settleScroll(page);await active(0);
      assert(await seq.locator('.scene.active .slip').evaluate(el=>{
        const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight+1;
      }),'first order must fit the pinned stage');
    } else await scrollToMid();
    const before=await paint(),y=await page.evaluate(()=>scrollY);
    await page.mouse.wheel(0,40);
    await page.waitForFunction(y=>scrollY>y+30,y);
    await settleScroll(page);
    assert(await paint()>before,'first wheel must advance the painted route');
    await scrollToMid();await active(1);
    const restoreBefore=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight}));
    await page.reload();
    await page.waitForFunction(()=>document.querySelector('#order').dataset.sequenceReady==='true');
    if(nativeReloadRestores) {
      await page.waitForFunction(y=>Math.abs(scrollY-y)<4,restoreBefore.y,{timeout:5000});
      await active(1);
    } else {
      console.log('LIMIT',engine,width,height,'native reload unsupported by static control; checking height and wheel response');
      await scrollToMid();
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),restoreBefore.height,'reload must retain reserved document height');
    const reloaded=await progress(),reloadedY=await page.evaluate(()=>scrollY);
    await page.mouse.wheel(0,60);
    await page.waitForFunction(y=>scrollY>y+40,reloadedY);
    await settleScroll(page);
    assert(await progress()>reloaded,'reload must not freeze order progress');
    await seq.evaluate(el=>scrollTo({top:scrollY+el.getBoundingClientRect().bottom-innerHeight*.25,behavior:'instant'}));
    await active(2);await settleScroll(page);
    assert(await progress()>.9);
    await scrollToMid();await active(1);
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await settleScroll(page);
    await active(0);assert.equal(await progress(),0);
    checks++;console.log('PASS',engine,'responsive home / native wheel / reverse / reload',width,height,mode);

    await page.goto(origin+'/portfolio.html');
    const labels={'naver-rank':'납품 완료','customer-portal':'자체 테스트','order-demo':'디자인 시안','inflow-demo':'디자인 시안'};
    for(const [kind,label] of Object.entries(labels)){
      const link=page.locator('#cases a[href="#'+kind+'"]');
      if(kind!=='naver-rank')await link.click();
      const scene=page.locator('#'+kind);
      await scene.waitFor({state:'visible'});
      assert.equal(await page.locator('.caseStudy:visible').count(),1);
      assert.equal(await link.locator('small').innerText(),label);
      assert.equal(await scene.locator('.kind').innerText(),label);
      const panel=scene.locator('.exhibit .panel');
      await panel.scrollIntoViewIfNeeded();
      await page.waitForFunction(slug=>window.__movingPanels.includes(slug),kind,{timeout:6000});
      await panel.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished)));
      assert.match(await scene.locator('figcaption').innerText(),/예시/);
      const layout=await scene.evaluate(el=>{
        const rect=selector=>el.querySelector(selector).getBoundingClientRect().toJSON();
        const rows=[...el.querySelectorAll('.record')];
        // Compare actual text extents to clipping edges. A visible font
        // overhang alone is not lost text, even if scrollHeight is larger.
        const clipped=node=>{
          if(node.scrollWidth>node.clientWidth+2)return true;
          const range=document.createRange();range.selectNodeContents(node);
          const lines=[...range.getClientRects()].filter(r=>r.width&&r.height);
          for(let parent=node;parent&&parent!==document.body;parent=parent.parentElement){
            const style=getComputedStyle(parent);
            if(!['hidden','clip'].includes(style.overflowY))continue;
            const margin=style.overflowY==='clip'?parseFloat(style.overflowClipMargin)||0:0;
            const box=parent.getBoundingClientRect();
            const top=box.top+parseFloat(style.borderTopWidth)-margin;
            const bottom=box.bottom-parseFloat(style.borderBottomWidth)+margin;
            if(lines.some(r=>r.top<top-2||r.bottom>bottom+2))return true;
          }
          return false;
        };
        return {stage:rect('.exhibit'),head:rect('.connect'),panel:rect('.panel'),caption:rect('figcaption'),
          count:rows.length,visible:rows.every(row=>row.offsetHeight>0&&Number(getComputedStyle(row).opacity)===1),
          clipped:[...el.querySelectorAll('h2,h3,p,.record,.connect,.cap,figcaption')].filter(clipped).map(n=>n.className||n.tagName)};
      });
      assert.equal(layout.count,3);assert(layout.visible,kind+' final results');
      const {stage,head,panel:box,caption}=layout;
      for(const item of [head,box,caption]){
        assert(item.left>=stage.left-1&&item.right<=stage.right+1&&item.top>=stage.top-1&&item.bottom<=stage.bottom+1,
          JSON.stringify({kind,...layout}));
      }
      assert(head.bottom+8<=box.top&&box.bottom+8<=caption.top,'case overlap '+JSON.stringify({kind,...layout}));
      assert.deepEqual(layout.clipped,[],kind+' final text clipping');
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    assert(await page.locator('#inflow-demo').isVisible(),'leaving the stage retains selected result');
    checks++;console.log('PASS',engine,'four labelled animated cases',width,height);

    await page.goto(origin+'/services.html');
    assert.equal(await page.locator('#milestones details').count(),7);
    for(const id of ['screen-review','handover','scope']){
      const step=page.locator('#'+id);
      await step.locator('summary').click();
      await page.waitForFunction(id=>document.getElementById(id).open,id);
      assert.equal(await page.locator('#milestones details[open]').count(),1);
      const expected=await step.locator('.smallPaper .panel h3').textContent();
      const activePaper=width>680?'#paper .panel':'#'+id+' .smallPaper .panel';
      await page.waitForFunction(([selector,title])=>document.querySelector(selector+' h3')?.textContent===title,[activePaper,expected]);
      assert(await page.locator(activePaper).isVisible());
      assert.equal(await page.locator(activePaper+' .record').count(),3);
    }
    await page.goto(origin+'/about.html');
    assert.deepEqual(await page.locator('.sp-brand-logo path').evaluateAll(nodes=>nodes.map(p=>p.getAttribute('d'))),paths);
    assert.equal(await page.locator('[data-nw-logo-intro]').count(),0);
    const roles=page.locator('#roleBoard');
    assert(await roles.locator('.panel.client').isVisible());
    const initial=await roles.locator('.panel.client').innerText();
    for(const [id,role] of [['1','staff'],['0','client']]){
      const action=page.locator('.lens [data-role="'+id+'"]');
      await action.click();
      const panel=roles.locator('.panel.'+role);
      await panel.waitFor({state:'visible'});
      await page.waitForFunction(role=>window.__movingPanels.includes(role),role,{timeout:6000});
      assert.equal(await action.getAttribute('aria-pressed'),'true');
      assert.equal(await roles.locator('.panel:visible').count(),1);
      const content=await panel.innerText();
      assert.match(content,/#NW-024/);
      if(role==='staff')assert.notEqual(content,initial);
      else assert.equal(content,initial);
    }
    assert.deepEqual(errors,[]);
    checks++;console.log('PASS',engine,'process reverse and studio emphasis, reduced motion enabled',width,height);
    await ctx.close();
   }
   await browser.close();browser=null;
  }
  console.log(JSON.stringify({motionChecks:checks,engines:['chromium','webkit'],viewports,reloadCapabilities,liveSubmissions:0}));
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
