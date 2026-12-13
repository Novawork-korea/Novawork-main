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
    const checkTouch=engine==='chromium'&&width===390;
    const desktopTour=engine==='chromium'&&width===1440&&height===900;
    const mobileTour=engine==='webkit'&&width===390;
    const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',hasTouch:checkTouch});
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

    // Observe real view entrances. Do not synthesize or fast-forward motion.
    await page.addInitScript(()=>{
      window.__openedViews=[];
      function observeEntrance(event){
        const pane=event.target.closest('#platform [data-screen]');
        if(pane&&!pane.hidden)window.__openedViews.push(pane.dataset.screen);
      }
      document.addEventListener('animationstart',observeEntrance);
      document.addEventListener('transitionstart',observeEntrance);
    });
    await page.goto(origin+'/index.html');
    const logo=page.locator('[data-nw-logo-intro] .nw-intro-piece');
    assert.equal(await logo.count(),17);
    const paths=await logo.evaluateAll(nodes=>nodes.map(p=>p.getAttribute('d')));
    const platform=page.locator('#platform');
    const workspace=platform.locator('.console');
    const connection=page.locator('#connection');
    const heading='#platform .pf-title[data-reveal]';
    const business='#business .intro[data-reveal]';
    // The business heading can already be in the first viewport on a tall
    // screen. The detailed workspace now follows the full-width workflow.
    assert.equal(await page.locator(heading+':not(.revealed)').count(),1,'offscreen workspace heading waits for entry');
    const top=el=>el.evaluate(node=>node.getBoundingClientRect().top);
    const center=async el=>{
      await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
      await settleScroll(page);
    };
    const wheel=async(el,delta)=>{
      const before=await top(el);
      const y=await page.evaluate(()=>scrollY);
      await page.mouse.wheel(0,delta);
      await page.waitForFunction(([y,d])=>(scrollY-y)*Math.sign(d)>Math.abs(d)*.7,[y,delta],{timeout:5000});
      await settleScroll(page);
      const shift=(before-await top(el))*Math.sign(delta);
      assert(shift>Math.abs(delta)*.6,'visible section must move with native scroll, shift='+shift);
    };
    for(const node of [page.locator('.hero'),page.locator('#business'),connection,platform,workspace]){
      assert(!['fixed','sticky'].includes(await node.evaluate(el=>getComputedStyle(el).position)),
        'no pin on homepage at '+width+'×'+height);
    }
    // Measure the stationary section, never an animating child. The initial
    // wheel must work immediately, even while the logo is assembling.
    await wheel(platform,60);
    await center(workspace);
    await wheel(platform,70);
    await wheel(platform,-70);
    const restoreBefore=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight}));
    await page.reload();
    if(nativeReloadRestores){
      await page.waitForFunction(y=>Math.abs(scrollY-y)<4,restoreBefore.y,{timeout:5000});
      // A restored scroll offset can be reported before the browser has
      // committed the frame. It must stay restored before the next wheel.
      await settleScroll(page);
      assert(Math.abs(await page.evaluate(()=>scrollY)-restoreBefore.y)<4,'restored position changed before wheel');
    }else{
      console.log('LIMIT',engine,width,height,'native reload unsupported by static control; checking height and wheel response');
      await center(workspace);
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),restoreBefore.height,'document height after reload');
    await wheel(platform,60);
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await settleScroll(page);
    assert.equal(await page.evaluate(()=>scrollY),0);
    checks++;console.log('PASS',engine,'ordinary-flow home / native wheel / reverse / reload',width,height);

    // Test the real same-document anchor separately from position fixtures.
    // Engines choose their own duration (and may skip easing in headless mode).
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior),'smooth');
    const readable=async selector=>{
      await page.waitForFunction(selector=>{
        const el=document.querySelector(selector);
        if(!el?.classList.contains('revealed'))return false;
        const rect=el.getBoundingClientRect(),style=getComputedStyle(el);
        return rect.width>0&&rect.height>0&&rect.top<innerHeight&&rect.bottom>0&&
          Number(style.opacity)>.99&&style.visibility==='visible';
      },selector,{timeout:5000});
    };
    await page.locator('.hero a[href="#business"]').first().click();
    await page.waitForURL(origin+'/index.html#business');
    await readable(business);
    await settleScroll(page);
    assert(await top(page.locator('#business'))<height,'fragment must bring the three business areas into view');
    assert(await top(page.locator('#business'))<await top(connection)&&await top(connection)<await top(platform),
      'business areas precede the workflow and then the detailed workspace');
    await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await center(page.locator(heading));
    await readable(heading);
    await center(page.locator(business));
    await readable(business);
    assert.equal(await page.locator(business+'.revealed').count(),1,'revealed content stays available on reverse scroll');
    checks++;console.log('PASS',engine,'native smooth anchor / reveal / fast forward and back',width,height);

    if(checkTouch){
      // Playwright's touchscreen.tap cannot drag. Exercise a full native swipe
      // via Chromium input emulation on a fresh entry, not a DOM touch event.
      await page.goto(origin+'/index.html?touch');
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      const session=await ctx.newCDPSession(page);
      const input=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:195,y}]:[]});
      await input('touchStart',580);
      for(const y of [550,505,460,420])await input('touchMove',y);
      await input('touchEnd');
      await page.waitForFunction(()=>scrollY>70,null,{timeout:5000});
      await settleScroll(page);
      await session.detach();
      checks++;console.log('PASS',engine,'emulated native touch scrolling',width,height);
    }

    // Keep the manual test independent of how long previous scrolls exposed the report.
    await page.goto(origin+'/index.html?manual');
    const buttons=platform.locator('button[data-view]');
    assert.deepEqual(await buttons.evaluateAll(nodes=>nodes.map(el=>[el.dataset.view,el.textContent.trim()])),
      [['today','내 업무'],['team','팀 현황'],['files','자료 공유']]);
    assert.equal(await platform.locator('[data-screen]').count(),3);
    assert.equal(await buttons.first().getAttribute('aria-pressed'),'true');
    assert(await platform.locator('[data-screen="today"]').isVisible());
    await center(workspace);
    const contents=new Set();
    for(const key of ['team','files','today']){
      const control=platform.locator('button[data-view="'+key+'"]');
      const pane=platform.locator('[data-screen="'+key+'"]');
      if(height<550)await center(control);
      await page.evaluate(()=>{window.__openedViews=[];});
      await control.click();
      await pane.waitFor({state:'visible'});
      assert.equal(await control.getAttribute('aria-controls'),await pane.getAttribute('id'));
      assert.equal(await control.getAttribute('aria-pressed'),'true');
      assert.equal(await platform.locator('button[data-view][aria-pressed="true"]').count(),1);
      assert.equal(await platform.locator('[data-screen]:visible').count(),1);
      await page.waitForFunction(key=>window.__openedViews.includes(key),key,{timeout:5000});
      // Inspect settled text, excluding continuous decorative animation.
      await pane.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true})
        .filter(a=>Number.isFinite(a.effect.getComputedTiming().endTime)).map(a=>a.finished)));
      const layout=await pane.evaluate(el=>{
        const frame=el.getBoundingClientRect();
        const text=el.innerText.trim();
        const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        const clipped=[];
        while(walker.nextNode()){
          const node=walker.currentNode;
          if(!node.nodeValue.trim()||node.parentElement.closest('svg'))continue;
          const range=document.createRange();range.selectNodeContents(node);
          const lines=[...range.getClientRects()].filter(r=>r.width&&r.height);
          if(!lines.length)continue;
          for(let parent=node.parentElement;parent&&parent!==document.body;parent=parent.parentElement){
            const s=getComputedStyle(parent);
            const clipX=['hidden','clip'].includes(s.overflowX);
            const clipY=['hidden','clip'].includes(s.overflowY);
            if(!clipX&&!clipY)continue;
            const r=parent.getBoundingClientRect();
            if(lines.some(l=>(clipX&&(l.left<r.left-2||l.right>r.right+2))||
               (clipY&&(l.top<r.top-3||l.bottom>r.bottom+3)))){
              clipped.push(node.nodeValue.trim().slice(0,40));break;
            }
          }
        }
        return {text,clipped,left:frame.left,right:frame.right,viewport:document.documentElement.clientWidth};
      });
      assert(layout.text.length>0,key+' shows no content');
      contents.add(layout.text);
      assert(layout.left>=-1&&layout.right<=layout.viewport+1,key+' overflows '+JSON.stringify(layout));
      assert.deepEqual(layout.clipped,[],engine+' '+width+' '+key+' clipped text');
    }
    assert.equal(contents.size,3,'platform views must show different content');
    checks++;console.log('PASS',engine,'three interactive platform views with visible motion',width,height);

    const revealRows=async selector=>{
      const rows=page.locator(selector+' details');
      for(const i of [0,1]){
        const summary=rows.nth(i).locator('summary');
        await center(summary);
        const visible=await summary.evaluate(el=>{
          const rect=el.getBoundingClientRect();
          return (Math.min(innerHeight,rect.bottom)-Math.max(document.querySelector('.site-header').getBoundingClientRect().bottom,rect.top))/rect.height;
        });
        assert(visible>=.85,engine+' '+selector+' summary '+i+' outside reading area: '+visible);
        await rows.nth(i).locator('p').waitFor({state:'visible',timeout:5000});
      }
      assert(await rows.first().locator('p').isVisible(),'earlier text stays readable');
      checks++;console.log('PASS',engine,'successive disclosures on entry',selector);
    };
    if(desktopTour||mobileTour){
      // The workflow runs independently of the detailed workspace below it.
      // Navigate afresh so earlier scroll fixtures cannot advance either tour.
      const workflow=connection.locator('#workflow');
      const stage=workflow.locator('.scene');
      const steps=workflow.locator('.sequence button');
      const caption=connection.locator('#caption');
      await page.goto(origin+'/index.html?workflow');
      assert.equal(await steps.count(),4);
      assert.equal(await workflow.getAttribute('data-scene'),'0');
      await center(stage);
      const initialY=await page.evaluate(()=>scrollY);
      const captions=[];
      for(const step of [0,1,2,3]){
        await page.waitForFunction(i=>document.querySelector('#connection #workflow').dataset.scene===String(i),
          step,{timeout:6000});
        assert(await stage.isVisible());
        assert.equal(await steps.nth(step).getAttribute('aria-pressed'),'true');
        assert.equal(await workflow.locator('.sequence button[aria-pressed="true"]').count(),1);
        assert(await caption.isVisible());
        captions.push((await caption.innerText()).trim());
      }
      assert(captions.every(Boolean)&&new Set(captions).size===4,'each step explains its result');
      assert.equal(await page.evaluate(()=>scrollY),initialY,'workflow must not move the viewport');
      assert(!await workflow.evaluate(el=>el.contains(document.activeElement)),'workflow must not take focus');
      checks++;console.log('PASS',engine,'workflow progresses from comparison to recorded decision');
      await page.goto(origin+'/index.html?workflow-manual');
      await center(stage);
      await steps.nth(2).click();
      await center(stage);
      assert.equal(await workflow.getAttribute('data-scene'),'2');
      assert.equal((await caption.innerText()).trim(),captions[2]);
      await page.waitForTimeout(3500); // Longer than a full automatic step, with the scene still visible.
      assert.equal(await workflow.getAttribute('data-scene'),'2','manual selection stops automatic advance');
      assert.equal(await steps.nth(2).getAttribute('aria-pressed'),'true');
      await steps.first().click();
      assert.equal(await workflow.getAttribute('data-scene'),'0');
      assert.equal((await caption.innerText()).trim(),captions[0]);
      checks++;console.log('PASS',engine,'manual workflow takeover and backward selection');
      await page.goto(origin+'/index.html');
      const report=platform.locator('#my-work .highlight');
      const waitState=state=>page.waitForFunction(state=>
        document.querySelector('#platform').dataset.state===state,state,{timeout:5000});
      await center(report);
      await waitState('pending');
      if(desktopTour){
        await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
        await settleScroll(page);
        await page.waitForTimeout(2400); // Longer than a normal step: hidden reports must not advance.
        assert.equal(await platform.getAttribute('data-state'),'pending');
        await center(report);
        const y=await page.evaluate(()=>scrollY);
        await waitState('returned');
        await waitState('pending');
        assert.equal(await report.locator('[data-version]').innerText(),'버전 3');
        await waitState('accepted');
        await platform.locator('#our-work').waitFor({state:'visible',timeout:5000});
        assert.equal(await platform.locator('[data-done]').innerText(),'2');
        await platform.locator('#our-files').waitFor({state:'visible',timeout:5000});
        assert.deepEqual(await platform.locator('[data-log] [data-record] dt').allTextContents(),
          ['v3','v3','v3','v2','v2']);
        assert.equal(await page.evaluate(()=>scrollY),y,'autoplay must not scroll the page');
        assert(!await platform.evaluate(el=>el.contains(document.activeElement)),'autoplay must not take focus');
        checks++;console.log('PASS',engine,'offscreen pause, automatic review, revision, team and files');
        await revealRows('#business');
      }else{
        await platform.locator('button[data-view="team"]').click();
        await page.waitForTimeout(2400);
        assert.equal(await platform.getAttribute('data-state'),'pending','manual selection cancels autoplay');
        assert(await platform.locator('#our-work').isVisible());
        checks++;console.log('PASS',engine,'manual takeover during automatic review');
      }
    }

    await page.goto(origin+'/services.html');
    assert.equal(await page.locator('#milestones details').count(),7);
    if(desktopTour||mobileTour){
      await center(page.locator('#scope summary'));
      await page.locator('#scope[open]').waitFor({state:'visible',timeout:6000});
      const sample=desktopTour?'#paper .panel':'#scope .smallPaper .panel';
      await page.locator(sample+' .matrix').waitFor({state:'visible',timeout:3000});
      checks++;console.log('PASS',engine,'visible process step and sample advance together');
      await page.goto(origin+'/services.html?manual');
    }
    for(const id of ['screen-review','handover','scope']){
      const step=page.locator('#'+id);
      await step.locator('summary').click();
      await page.waitForFunction(id=>document.getElementById(id).open,id);
      assert.equal(await page.locator('#milestones details[open]').count(),1);
      const expected=await step.locator('.smallPaper .panel h3').textContent();
      const activePaper=width>680&&height>600?'#paper .panel':'#'+id+' .smallPaper .panel';
      await page.waitForFunction(([selector,title])=>document.querySelector(selector+' h3')?.textContent===title,[activePaper,expected]);
      assert(await page.locator(activePaper).isVisible());
      assert.equal(await page.locator(activePaper+' .record').count(),3);
    }
    if(mobileTour){
      // Let focus placement and the native disclosure toggle complete before
      // scrolling away to the questions. These are separate user actions.
      await settleScroll(page);
      await revealRows('.sp-faq-list');
    }
    await page.goto(origin+'/about.html');
    assert.deepEqual(await page.locator('.sp-brand-logo path').evaluateAll(nodes=>nodes.map(p=>p.getAttribute('d'))),paths);
    assert.equal(await page.locator('[data-nw-logo-intro]').count(),0);
    const scene=page.locator('#architecture');
    const network=scene.locator('svg.network').first();
    assert(await network.isVisible());
    await page.waitForFunction(()=>document.querySelector('#architecture').hasAttribute('data-progress'));
    const readNetwork=()=>scene.evaluate(el=>({
      progress:Number(el.dataset.progress),
      paint:[...el.querySelectorAll('.network .trunk')].map(path=>getComputedStyle(path).strokeDashoffset)
    }));
    const start=await readNetwork();
    assert(start.paint.length>0,'missing illustrated links');
    await center(network);
    const mid=await readNetwork();
    await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
    await settleScroll(page);
    const end=await readNetwork();
    assert(start.progress>=0&&mid.progress>=start.progress&&mid.progress<=end.progress&&
      end.progress>start.progress&&end.progress<=1,JSON.stringify({start,mid,end}));
    assert.notDeepEqual(end.paint,start.paint,'scroll must actually draw the links');
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await settleScroll(page);
    await page.waitForFunction(before=>{
      const scene=document.querySelector('#architecture');
      return Math.abs(Number(scene.dataset.progress)-before.progress)<.001&&
        [...scene.querySelectorAll('.network .trunk')].every((path,i)=>getComputedStyle(path).strokeDashoffset===before.paint[i]);
    },start,{timeout:5000});
    if(desktopTour||mobileTour){
      await page.goto(origin+'/about.html?tour');
      assert.equal(await scene.locator('[data-decision]').innerText(),'검토 중');
      await center(scene.locator('.netCanvas'));
      for(const decision of ['반려','승인']){
        await page.waitForFunction(value=>
          document.querySelector('#architecture [data-decision]').textContent===value,
          decision,{timeout:6000});
        assert.equal(await scene.locator('button[aria-pressed="true"]').innerText(),decision);
      }
      assert.deepEqual(await scene.locator('.outcome b').allTextContents(),['승인본 공유','결재 이력 확인']);
      checks++;console.log('PASS',engine,'automatic decision and role outcomes');
    }
    assert.deepEqual(errors,[]);
    checks++;console.log('PASS',engine,'process disclosures and reversible architecture drawing, reduced motion enabled',width,height);
    await ctx.close();
   }
   await browser.close();browser=null;
  }
  console.log(JSON.stringify({motionChecks:checks,engines:['chromium','webkit'],viewports,reloadCapabilities,liveSubmissions:0}));
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
