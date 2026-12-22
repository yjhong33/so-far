import test from 'node:test';import assert from 'node:assert/strict';
import {THEMES,themeOf,applyTheme,NOTE_PAPER,NOTE_INK} from '../src/themes.js';
import {createProject} from '../src/core.js';
import {LOOK_FIELDS} from '../src/monthLook.js';

test('projects and backups without a theme (or with an unknown one) are the basic theme',()=>{
 assert.deepEqual(THEMES,['basic','cover','film','instant','note','mono','seasons','christmas']);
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

test('every theme gives a complete look; 계절 follows the season; 기본 and 커버 keep a photo background',async()=>{
 const {SEASONS,seasonOf}=await import('../src/themes.js');
 for(const id of THEMES){const p=createProject(2026,4);p.background='photo-1';applyTheme(p,id);assert.equal(themeOf(p),id);
  if(id==='basic'||id==='cover')assert.equal(p.background,'photo-1');else{assert.equal(p.background,null);assert.equal(p.defaultBackground,'plain');assert.match(p.plainColor,/^#[0-9a-f]{6}$/);assert.match(p.textColor,/^#[0-9a-f]{6}$/)}}
 assert.deepEqual([12,1,3,6,9].map(seasonOf),['winter','winter','spring','summer','autumn']);
 const dec=applyTheme(createProject(2026,12),'seasons'),jul=applyTheme(createProject(2026,7),'seasons');assert.equal(dec.plainColor,SEASONS.winter.paper);assert.equal(jul.plainColor,SEASONS.summer.paper);
});
test('커버 lays the calendar out under the cover photo, in every ratio',async()=>{
 const {geometry,formats}=await import('../src/core.js');
 for(const [w,h] of Object.values(formats)){const W=1080,H=Math.round(1080*h/w),p=applyTheme(createProject(2026,12),'cover'),l=geometry(p,W,H);assert.ok(l.heroH>0&&l.top>=l.heroH,'calendar starts below the cover');const last=l.slots.at(-1);assert.ok(l.top+(last.y+last.h)*l.scale<=H+1,'last row inside the page');assert.ok(W*(1-l.scale)/2+l.x0*l.scale>=0)}
 const basic=geometry(createProject(2026,12),1080,1920);assert.equal(basic.heroH,undefined);
});
