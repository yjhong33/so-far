import test from 'node:test';import assert from 'node:assert/strict';
import {THEMES,themeOf,applyTheme,NOTE_PAPER,NOTE_INK} from '../src/themes.js';
import {createProject} from '../src/core.js';
import {LOOK_FIELDS} from '../src/monthLook.js';

test('projects and backups without a theme (or with an unknown one) are the basic theme',()=>{
 assert.deepEqual(THEMES,['basic','bignum','mood','checker','stamp','editorial','pop','doodle','scrap','minimal','cover','diary','receipt','film','instant','note','mono','seasons','christmas']);
 assert.equal(themeOf(createProject(2026,12)),'basic');assert.equal(themeOf({theme:'neon'}),'basic');assert.equal(themeOf(null),'basic');
});
test('모눈 노트 brings its paper look; basic goes back to the month scenery and drops the field',()=>{
 const p=createProject(2026,12),fresh=createProject(2026,12);p.background='asset-1';p.backgroundCrop={zoom:2};
 applyTheme(p,'note');assert.equal(p.theme,'note');assert.equal(p.defaultBackground,'plain');assert.equal(p.background,null);assert.equal(p.plainColor,NOTE_PAPER);assert.equal(p.textColor,NOTE_INK);assert.equal(p.dim,0);
 applyTheme(p,'basic');assert.equal(p.theme,undefined,'cleared (undefined, so Object.assign onto a saved calendar clears it too)');assert.equal(p.defaultBackground,fresh.defaultBackground);assert.equal(p.dim,fresh.dim);
 // basic + default look compares equal to a fresh project, so the month look is cleared instead of stored
 assert.ok(LOOK_FIELDS.every(f=>JSON.stringify(p[f]??null)===JSON.stringify(fresh[f]??null)));
});
test('the month look carries the theme to a new calendar for that month',()=>{assert.ok(LOOK_FIELDS.includes('theme'))});

test('every theme gives a complete look; 계절 follows the season; 기본, 커버, 다이어리 and 영수증 keep a photo background',async()=>{
 const {SEASONS,seasonOf}=await import('../src/themes.js');
 for(const id of THEMES){const p=createProject(2026,4);p.background='photo-1';applyTheme(p,id);assert.equal(themeOf(p),id);
  if(['basic','cover','diary','receipt'].includes(id))assert.equal(p.background,'photo-1');else{assert.equal(p.background,null);assert.equal(p.defaultBackground,'plain');assert.match(p.plainColor,/^#[0-9a-f]{6}$/);assert.match(p.textColor,/^#[0-9a-f]{6}$/)}}
 assert.deepEqual([12,1,3,6,9].map(seasonOf),['winter','winter','spring','summer','autumn']);
 const dec=applyTheme(createProject(2026,12),'seasons'),jul=applyTheme(createProject(2026,7),'seasons');assert.equal(dec.plainColor,SEASONS.winter.paper);assert.equal(jul.plainColor,SEASONS.summer.paper);
});
test('커버 puts the cover photo on top (portrait) or on the left (landscape) and keeps the calendar beside it',async()=>{
 const {geometry,formats}=await import('../src/core.js');
 for(const [w,h] of Object.values(formats)){const W=1080,H=Math.round(1080*h/w),p=applyTheme(createProject(2026,12),'cover'),l=geometry(p,W,H),last=l.slots.at(-1);
  if(W>H){assert.ok(l.hero.w>0&&l.hero.h===H,'cover panel on the left');assert.ok(l.left+l.x0*l.scale>=l.hero.w,'calendar right of the cover');assert.ok(l.left+(last.x+last.w)*l.scale<=W+1,'calendar inside the page')}
  else{assert.ok(l.heroH>0&&l.top>=l.heroH,'calendar starts below the cover');assert.ok(l.left+l.x0*l.scale>=0)}
  assert.ok(l.top+(last.y+last.h)*l.scale<=H+1,'last row inside the page')}
const basic=geometry(createProject(2026,12),1080,1920);assert.equal(basic.heroH,undefined);
});

test('다이어리 · 영수증 put the whole calendar inside a paper card on the page, in every ratio',async()=>{
 const {geometry,formats}=await import('../src/core.js');
 for(const id of ['diary','receipt'])for(const [w,h] of Object.values(formats))for(const month of [2,8,12]){const W=1080,H=Math.round(1080*h/w),p=applyTheme(createProject(2026,month),id),l=geometry(p,W,H),c=l.card;
  assert.ok(c.x>=0&&c.y>=0&&c.x+c.w<=W+1&&c.y+c.h<=H+1,`card inside the page (${id} ${w}:${h})`);assert.equal(l.left,c.x);assert.equal(l.top,c.y);
  for(const s of l.slots){assert.ok(s.x>=0&&s.x+s.w<=c.w+1&&s.y+s.h<=c.h,'every day inside the card')}}
});
