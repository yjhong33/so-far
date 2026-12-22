import test from 'node:test';import assert from 'node:assert/strict';
import {THEMES,themeOf,applyTheme,NOTE_PAPER,NOTE_INK} from '../src/themes.js';
import {createProject} from '../src/core.js';
import {LOOK_FIELDS} from '../src/monthLook.js';

test('projects and backups without a theme (or with an unknown one) are the basic theme',()=>{
 assert.deepEqual(THEMES,['basic','note']);
 assert.equal(themeOf(createProject(2026,12)),'basic');assert.equal(themeOf({theme:'film'}),'basic');assert.equal(themeOf(null),'basic');
});
test('모눈 노트 brings its paper look; basic goes back to the month scenery and drops the field',()=>{
 const p=createProject(2026,12),fresh=createProject(2026,12);p.background='asset-1';p.backgroundCrop={zoom:2};
 applyTheme(p,'note');assert.equal(p.theme,'note');assert.equal(p.defaultBackground,'plain');assert.equal(p.background,null);assert.equal(p.plainColor,NOTE_PAPER);assert.equal(p.textColor,NOTE_INK);assert.equal(p.dim,0);
 applyTheme(p,'basic');assert.equal('theme' in p,false);assert.equal(p.defaultBackground,fresh.defaultBackground);assert.equal(p.dim,fresh.dim);
 // basic + default look compares equal to a fresh project, so the month look is cleared instead of stored
 assert.ok(LOOK_FIELDS.every(f=>JSON.stringify(p[f]??null)===JSON.stringify(fresh[f]??null)));
});
test('the month look carries the theme to a new calendar for that month',()=>{assert.ok(LOOK_FIELDS.includes('theme'))});
