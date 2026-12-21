// Korean UI unless the test asks otherwise: Chromium takes its language from LANG.
process.env.LANG=process.env.TEST_LANG||'ko_KR.UTF-8';
// Day picker layout on an iPhone-sized screen (notch and home bar simulated with #app padding 59/34):
//  - the heading is one line (date + weekday, a small hint chip, arrows); no second hint line;
//  - the view switch stays as two labelled buttons under the calendar;
//  - the photo cards are large and the scrub bubble does not overlap the cards;
//  - the day number rolls digit by digit and the weekday after it, without leaking text into the heading;
//  - grid: scrolling takes the view switch away and keeps the day heading pinned.
// The native LookbackPhotos plugin is mocked (same mock as day-picker.cjs). Real iPhone rendering is NOT covered.
const assert=require('node:assert/strict');const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.env.BASE||'http://127.0.0.1:3001';
const src=fs.readFileSync(__dirname+'/day-picker.cjs','utf8');const mock=eval('('+src.slice(src.indexOf('const mock=')+11,src.indexOf('(async()=>')).trim().replace(/;$/,'')+')');
const notch=()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#app{padding-top:59px!important;padding-bottom:34px!important}';document.head.append(s)});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'});
 const open=async(width,height,view)=>{const ctx=await browser.newContext({viewport:{width,height}});await ctx.addInitScript(v=>{localStorage.setItem('sofar.intro.v3','done');localStorage.setItem('mock.status','authorized');localStorage.setItem('lookback.dayView',v)},view);await ctx.addInitScript(mock);await ctx.addInitScript(notch);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(BASE);await p.waitForFunction(()=>window.__sofar?.page==='home');await p.locator('.home-calendar-picker').click();await p.locator('#daypick-title .day-num').waitFor();await p.waitForTimeout(600);return {ctx,p,errors}};
 const box=(p,s)=>p.locator(s).first().evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,b:r.bottom,r:r.right,w:r.width,h:r.height}});
 // Flow view, iPhone 15 size
 {const {ctx,p,errors}=await open(393,852,'flow');
  const head=await box(p,'.daypick-day-head');assert.equal(Math.round(head.h),48,'one-line heading');
  assert.equal(await p.locator('.daypick-day-head p').count(),1);assert.match(await p.locator('.daypick-day-head p').textContent(),/^눌러서 펼쳐 보기$/,'hint is a short chip, no photo count');
  const chip=await box(p,'.daypick-hint-text'),h2=await box(p,'#daypick-title'),nav=await box(p,'.daypick-nav');assert.ok(chip.x>h2.r&&chip.r<=nav.x+1&&chip.h<=24,'chip sits between the date and the arrows');
  assert.equal(await p.locator('.daypick-views button').count(),2,'two labelled view buttons stay');const pv=await box(p,'.daypick-preview-button'),vw=await box(p,'.daypick-views');assert.equal(Math.round(vw.y-pv.b),16,'switch 16 under the calendar');assert.ok(Math.abs(head.y-vw.b)<=1,'heading right under the switch');
  const card=await box(p,'.flow-item.center .flow-stack-card');assert.ok(card.h>=130,`photo card is large (${Math.round(card.h)})`);
  // scrub bubble stays clear of the cards
  const sb=await box(p,'.flow-days');await p.mouse.move(sb.x+sb.w*.45,sb.y+sb.h/2);await p.mouse.down();await p.mouse.move(sb.x+sb.w*.47,sb.y+sb.h/2,{steps:3});await p.waitForTimeout(300);
  const bub=await box(p,'.flow-scrub-bubble'),cards=await p.locator('.flow-stack-front').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {x:r.left,r:r.right,b:r.bottom}}));const hit=cards.filter(c=>c.r>bub.x&&c.x<bub.r&&c.b>bub.y+1);assert.ok(bub.h>20&&!hit.length,`bubble clear of the cards above it (${JSON.stringify({bub,hit})})`);await p.mouse.up();await p.waitForTimeout(900);
  // the title rolls: digits first, then the weekday; the heading text stays clean while it runs
  const roll=await p.evaluate(async()=>{const t=document.querySelector('#daypick-title'),before=t.textContent;document.querySelector('.daypick-nav [aria-label]:last-child').click();await new Promise(r=>setTimeout(r,60));const t2=document.querySelector('#daypick-title');return {before,after:t2.textContent,ghost:!!document.querySelector('.daypick-title-ghost'),moving:t2.getAnimations({subtree:true}).length,wd:getComputedStyle(t2.querySelector('.wd')).fontSize,num:getComputedStyle(t2.querySelector('.day-num')).fontSize}});
  assert.notEqual(roll.before,roll.after);assert.match(roll.after,/^\d+일 .요일$/,`heading text stays clean (${roll.after})`);assert.ok(roll.ghost&&roll.moving>0,'old title rolls out, new one rolls in');assert.ok(parseFloat(roll.wd)<parseFloat(roll.num),'weekday smaller than the day number');
  await p.waitForTimeout(700);assert.equal(await p.locator('.daypick-title-ghost').count(),0,'rolling copy is removed');
  assert.deepEqual(errors,[]);await ctx.close()}
 // Grid view: the switch scrolls away, the heading stays pinned
 {const {ctx,p,errors}=await open(390,760,'grid');
  for(let i=0;i<20;i++){const can=await p.evaluate(()=>{const s=document.querySelector('#daypick-day');return s.scrollHeight-s.clientHeight});if(can>40)break;await p.locator('.daypick-nav [aria-label]:last-child').click();await p.waitForTimeout(700)}
  const sec=await box(p,'#daypick-day');assert.equal(await p.locator('#daypick-day .daypick-views').count(),1,'switch is part of the scrolling area');
  await p.evaluate(()=>document.querySelector('#daypick-day').scrollTo({top:200}));await p.waitForTimeout(300);
  const vw=await box(p,'.daypick-views'),head=await box(p,'.daypick-day-head');assert.ok(vw.b<=sec.y+1,'switch scrolled out of view');assert.ok(Math.abs(head.y-sec.y)<=1,'heading pinned to the top');
  const day=await p.locator('.day-num').textContent();await p.locator('.daypick-nav [aria-label]:last-child').click();await p.waitForFunction(d=>document.querySelector('.day-num')?.textContent!==d,day);await p.waitForTimeout(700);
  const st=await p.evaluate(()=>{const s=document.querySelector('#daypick-day'),h=s.querySelector('.daypick-day-head');return {top:s.scrollTop,head:h.offsetTop,max:s.scrollHeight-s.clientHeight}});assert.ok(st.top>=Math.min(st.head,st.max)-1,'next day keeps the switch tucked away');
  await p.evaluate(()=>document.querySelector('#daypick-day').scrollTo({top:0}));await p.locator('.daypick-views [data-view=flow]').click();await p.locator('.flow-stack').first().waitFor();assert.equal(await p.locator('.daypick-views').count(),1);assert.equal(await p.locator('#daypick-day .daypick-views').count(),0,'flow keeps the switch fixed above');
  assert.deepEqual(errors,[]);await ctx.close()}
 await browser.close();console.log('daypick-layout: ok')})().catch(e=>{console.error(e);process.exit(1)});
