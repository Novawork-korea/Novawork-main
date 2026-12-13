// Native engine checks for the approved subpage redesign. No live submissions.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp' };
const server = http.createServer((req,res)=>{
  const file=path.resolve(root, '.'+new URL(req.url,'http://localhost').pathname);
  if (!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) {res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const viewports=[[360,640],[390,844],[820,900],[1440,900],[1440,480],[820,360]];
const pages=['index','services','about','contact'];
const topicGroups=[['system','platform'],['program','automation'],['website','training']];
const topics=topicGroups.flat();
const retired=['naver-rank','customer-portal','order-demo','inflow-demo'];
let checks=0, origin, browser;
const reports=[];
async function isolatedContext(options={}) {
  const ctx=await browser.newContext(options);
  await ctx.route('**/*',route=>{
    const req=route.request();
    if(req.url().startsWith(origin+'/')&&['GET','HEAD'].includes(req.method())) return route.continue();
    // External analytics are stubbed; every external form/API request is blocked.
    if(req.resourceType()==='script')return route.fulfill({status:200,contentType:'application/javascript',body:''});
    return route.abort('blockedbyclient');
  });
  return ctx;
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+server.address().port;
  try {
    for (const [engine,type] of [['chromium',chromium],['webkit',webkit]]) {
      browser=await type.launch();
      for (const [width,height] of viewports) {
        const context=await isolatedContext({viewport:{width,height},reducedMotion:width===390?'reduce':'no-preference'});
        const page=await context.newPage();
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        for(const name of pages) {
          console.log('CHECK',engine,name,width+'x'+height);
          await page.goto(origin+'/'+name+'.html');
          await page.locator('h1').waitFor({state:'visible'});
          assert.equal(await page.locator('h1').count(),1);
          // Check final readable text, not a panel midway through its entrance.
          // An unrendered disclosure can own an animation whose finished
          // promise never resolves. Wait for painted elements, with a hard
          // deadline so a stuck visible transition fails the specific check.
          await page.waitForFunction(()=>{
            if(document.fonts.status!=='loaded')return false;
            const visible=document.querySelectorAll('#paper .panel,main [data-reveal].revealed');
            return [...visible].every(el=>el.getAnimations({subtree:true}).every(a=>{
              const target=a.effect?.target;
              if(!target?.getClientRects?.().length||!Number.isFinite(a.effect.getComputedTiming().endTime))return true;
              return a.playState==='finished'||a.playState==='idle';
            }));
          },null,{timeout:8000});
          const layout=await page.evaluate(()=>{
            const d=document,w=window;
            const outside=[...d.querySelectorAll('main *')].filter(el=>{
              const r=el.getBoundingClientRect(),s=getComputedStyle(el);
              // SVG internal coordinates may extend outside a clipped illustration.
              // Test the actual rendered SVG frame rather than its construction guides.
              if(el.ownerSVGElement)return false;
              // Moving illustrations may sit outside their clipping stage. Check the
              // actual horizontal paint bounds, not an intentionally hidden plane.
              let left=r.left,right=r.right;
              for(let parent=el.parentElement;parent&&parent!==d.body;parent=parent.parentElement){
                const ps=getComputedStyle(parent);
                if(['hidden','clip','scroll','auto'].includes(ps.overflowX)){
                  const pr=parent.getBoundingClientRect();left=Math.max(left,pr.left);right=Math.min(right,pr.right);
                }
              }
              return r.width>0&&right>left&&s.display!=='none'&&(left< -1||right>d.documentElement.clientWidth+1);
            }).map(el=>el.tagName+'.'+el.className);
            // Korean glyphs can extend a few pixels beyond their line box.
            // A taller scrollHeight is only clipping where an actual paint
            // boundary cuts the rendered text. Check ancestors as well.
            const clipped=el=>{
              if(!el.getBoundingClientRect().width)return false;
              if(el.scrollWidth>el.clientWidth+2)return true;
              const range=d.createRange();range.selectNodeContents(el);
              const lines=[...range.getClientRects()].filter(r=>r.width&&r.height);
              for(let node=el;node&&node!==d.body;node=node.parentElement){
                const style=getComputedStyle(node);
                if(!['hidden','clip'].includes(style.overflowY))continue;
                const margin=style.overflowY==='clip'?parseFloat(style.overflowClipMargin)||0:0;
                const box=node.getBoundingClientRect();
                const top=box.top+parseFloat(style.borderTopWidth)-margin;
                const bottom=box.bottom-parseFloat(style.borderBottomWidth)+margin;
                if(lines.some(r=>r.top<top-2||r.bottom>bottom+2))return true;
              }
              return false;
            };
            const textClipped=[...d.querySelectorAll('main p,main h1,main h2,main h3,main dt,main dd,main a,main summary,main button,main label,main [data-view]')]
              .filter(clipped).map(el=>el.textContent.trim().slice(0,55));
            return {width:w.innerWidth,height:w.innerHeight,documentWidth:d.documentElement.scrollWidth,clientWidth:d.documentElement.clientWidth,outside,textClipped};
          });
          assert(layout.documentWidth<=layout.clientWidth,JSON.stringify(layout));
          assert.deepEqual(layout.outside,[],engine+' '+name+' '+width);
          assert.deepEqual(layout.textClipped,[],engine+' clipped text '+name+' '+width);
          // Quick down/up navigation must leave normal document scrolling usable.
          await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
          await page.waitForFunction(()=>document.querySelector('#site-footer').getBoundingClientRect().top<innerHeight);
          assert(await page.locator('#site-footer').isVisible());
          await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
          const compact=await page.locator('.menu-toggle').isVisible();
          assert.equal(compact,width<=960,engine+' '+name+' responsive navigation '+width);
          assert.equal(await page.locator('.desktop-nav').isVisible(),!compact);
          if(compact) {
            await page.locator('.menu-toggle').click();
            assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'true');
            assert(await page.locator('#mobile-nav a[href="contact.html"]').isVisible());
            await page.keyboard.press('Escape');
            assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
          }
          if(name==='index') {
            const rows=page.locator('#business details');
            assert.equal(await rows.count(),topicGroups.length);
            for(let i=0;i<topicGroups.length;i++) {
              const row=rows.nth(i);
              const summary=row.locator('summary');
              // Stop the guided tour with real focus. A previously revealed
              // group must be closable before we test manual selection.
              await summary.focus();
              if(await row.evaluate(el=>el.open)) {
                await summary.press('Enter');
                assert.equal(await row.evaluate(el=>el.open),false);
              }
              await summary.click();
              assert(await row.evaluate(el=>el.open));
              assert.equal(await page.locator('#business details[open]').count(),1);
              const links=row.locator('a[href^="contact.html?topic="]:visible');
              const keys=await links.evaluateAll(nodes=>nodes.map(el=>new URL(el.href).searchParams.get('topic')));
              assert.deepEqual(keys.sort(),[...topicGroups[i]].sort(),'two distinct consultation topics in group '+i);
            }
          }
          if(name==='about')assert.equal(await page.locator('.sp-brand-logo path').count(),17);
          if(name==='services') {
            const summary=page.locator('.sp-faq-list summary').first();
            await summary.click();assert(await page.locator('.sp-faq-list details').first().evaluate(el=>el.open));
            await summary.click();
          }
          await page.reload();
          assert.equal(await page.locator('main h1').count(),1);
          assert.deepEqual(errors,[],engine+' runtime errors');
          reports.push({engine,page:name,...layout});checks++;
          console.log('PASS',engine,name,width+'x'+height);
        }
        await context.close();
      }
      const context=await isolatedContext({viewport:{width:390,height:844}}), page=await context.newPage();
      // The old public address is a safe bridge, never an alternate case catalog.
      for(const slug of retired) {
        await page.goto(origin+'/portfolio.html#'+slug,{waitUntil:'commit'});
        await page.waitForURL(origin+'/index.html#business');
        await page.locator('#business').waitFor({state:'visible'});
        assert.equal(page.url(),origin+'/index.html#business');
        await page.goto(origin+'/contact.html?case='+slug);
        assert.equal(await page.locator('#contact-topic').inputValue(),'');
        assert.equal(await page.locator('#contact-service').inputValue(),'');
      }
      checks++;console.log('PASS',engine,'retired work redirects and discarded case defaults');
      for(const key of topics) {
        await page.goto(origin+'/index.html#business');
        const link=page.locator('#business a[href="contact.html?topic='+key+'"]');
        assert.equal(await link.count(),1,key+' consultation link');
        const row=page.locator('#business details').filter({has:page.locator('a[href="contact.html?topic='+key+'"]')});
        if(!await row.evaluate(el=>el.open))await row.locator('summary').click();
        await link.click();
        await page.waitForURL(origin+'/contact.html?topic='+key);
        assert.equal(await page.locator('#contact-topic').inputValue(),key);
        assert.equal(await page.locator('#contact-service').inputValue(),'','no duplicated topic');
        assert.equal(await page.locator('#contact-message').inputValue(),'');
        assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0);
        // Empty required inputs must be rejected locally, without sending a request.
        await page.locator('button[type="submit"]').click();
        for(const field of ['name','privacy','message']){
          assert.equal(await page.locator('#contact-'+field).getAttribute('aria-invalid'),'true');
        }
        await page.goBack();
        assert.equal(page.url(),origin+'/index.html#business');
        assert(await row.locator('summary').isVisible());
        await row.locator('summary').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await page.waitForFunction(key=>{
          const summary=document.querySelector('#business a[href="contact.html?topic='+key+'"]').closest('details').querySelector('summary');
          for(let node=summary;node;node=node.parentElement){
            const style=getComputedStyle(node);
            if(style.visibility!=='visible'||Number(style.opacity)<.99)return false;
          }
          return true;
        },key,{timeout:5000});
        checks++;console.log('PASS',engine,'business consultation',key);
      }
      for(const [query,key] of [
        ['case=__proto__',''],['topic=constructor',''],['topic=training&case=order-demo','training'],
        ['service=automation','automation']
      ]){
        await page.goto(origin+'/contact.html?'+query);
        assert.equal(await page.locator('#contact-topic').inputValue(),key,query);
        assert.equal(await page.locator('#contact-service').inputValue(),'',query);
      }
      checks++;
      // Browser-restored content must win over URL defaults at script startup.
      await page.addInitScript(()=>{
        new MutationObserver((changes,observer)=>{
          const field=document.querySelector('#contact-service');
          if(field){field.value='Restored visitor text';observer.disconnect();}
        }).observe(document,{childList:true,subtree:true});
      });
      await page.goto(origin+'/contact.html?case=naver-rank');
      assert.equal(await page.locator('#contact-service').inputValue(),'Restored visitor text');checks++;
      await page.goto(origin+'/contact.html?topic=training');
      assert.equal(await page.locator('#contact-service').inputValue(),'Restored visitor text');
      await context.close();
      const fallback=await isolatedContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
      const staticPage=await fallback.newPage();
      await staticPage.goto(origin+'/index.html');
      assert.deepEqual(await staticPage.locator('#platform [data-screen]:visible').evaluateAll(nodes=>nodes.map(n=>n.dataset.screen)),
        ['today','team','files']);
      assert.equal(await staticPage.locator('#platform button[data-view]:visible').count(),0);
      assert.deepEqual(await staticPage.locator('main [data-reveal]').evaluateAll(nodes=>nodes.filter(el=>
        Number(getComputedStyle(el).opacity)===0||getComputedStyle(el).visibility==='hidden'
      ).map(el=>el.className)),[],'without scripts, scroll reveals must not hide content');
      assert.equal(await staticPage.locator('#business details summary:visible').count(),topicGroups.length);
      for(const row of await staticPage.locator('#business details').all()){
        if(!await row.evaluate(el=>el.open))await row.locator('summary').click();
        assert.equal(await row.locator('a[href^="contact.html?topic="]:visible').count(),2);
      }
      assert(await staticPage.locator('main a[href="contact.html"]').first().isVisible());
      await staticPage.goto(origin+'/about.html');
      assert(await staticPage.locator('#architecture .network').first().isVisible());
      await staticPage.goto(origin+'/contact.html');
      assert(await staticPage.locator('button[type="submit"]').isDisabled());
      await fallback.close();checks++;
      await browser.close();browser=null;
    }
    console.log(JSON.stringify({checks,engines:['chromium','webkit'],viewports,layoutReports:reports.length,liveSubmissions:0}));
  } finally {if(browser)await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
