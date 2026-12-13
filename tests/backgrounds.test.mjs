import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core.js';
import {defaultBackgroundURL} from '../src/backgrounds.js';
test('new projects keep the selected monthly preset through backup serialization',()=>{
 const paths=new Set();for(let month=1;month<=12;month++){const project=JSON.parse(JSON.stringify(createProject(2026,month)));paths.add(defaultBackgroundURL(project));assert.ok(project.dim>=.22&&project.dim<=.5);assert.equal(project.defaultBackground,`month-${String(month).padStart(2,'0')}`)}assert.equal(paths.size,12);
});
test('legacy defaults keep the original background without mutation',()=>{
 for(const key of [undefined,'coast']){const project={month:12,defaultBackground:key,dim:.17};const snapshot=structuredClone(project);assert.equal(defaultBackgroundURL(project),'/default-coast.png');assert.deepEqual(project,snapshot)}
});
