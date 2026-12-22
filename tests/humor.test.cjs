'use strict';
// Run from the repository root with node --test tests/*.cjs.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function load(saved = null) {
  const context = vm.createContext({
    AppStore: {getItem: () => saved},
    challenge: (name, icon, description, count, goal) => ({name, count:Math.min(count,goal), goal})
  });
  for (const file of ['js/features/humor-library.js','js/features/humor.js']) {
    vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
  }
  return vm.runInContext('({ ...HumorLibrary, goals: Humor.goals })',context);
}

test('Jokes have unique IDs, setups, complete punchlines and both levels in every category',()=>{
  const {jokes}=load();
  const expected={Math:40,Computers:35,Money:25,Animals:50,School:35,Science:30,Food:30,'Knock-knock':25,Silly:30};
  assert.equal(jokes.length,300);
  assert.equal(new Set(jokes.map(j=>j.id)).size,300);
  assert.equal(new Set(jokes.map(j=>j.question.toLowerCase())).size,300);
  for (const [category,n] of Object.entries(expected)) {
    const rows=jokes.filter(j=>j.category===category);
    assert.equal(rows.length,n,category);
    assert.equal(new Set(rows.map(j=>j.tricky)).size,2);
    for (const j of rows) assert.ok(j.question.trim() && j.answer.trim() && !j.answer.includes('|'));
  }
});

test('Riddles have unique questions, a hint and three distinct choices',()=>{
  const {riddles}=load();
  assert.equal(riddles.length,30);
  assert.equal(new Set(riddles.map(r=>r.question)).size,30);
  assert.equal(new Set(riddles.map(r=>r.id)).size,30);
  for(const r of riddles) {
    assert.ok(r.hint && r.question && r.answer);
    assert.equal(r.others.length,2);
    assert.equal(new Set([r.answer,...r.others]).size,3);
  }
});

test('Badge totals ignore duplicate, unknown, skipped and malformed records',()=>{
  for(const raw of [null,'{','null','{"heard":1}']) assert.ok(load(raw).goals().every(g=>g.count===0));
  const d={heard:['Math1','Math1','Unknown'],played:['r1'],solved:['r2','r2','r100']};
  assert.deepEqual(Array.from(load(JSON.stringify(d)).goals(),g=>g.count),[1,1,0,1,1,1]);
});

test('Full library and lifetime favorite milestones earn all six badges',()=>{
  const {jokes,riddles}=load();
  const heard=jokes.map(j=>j.id);
  const data={heard,saved:heard.slice(0,15),favorites:[],solved:riddles.slice(0,25).map(r=>r.id)};
  const goals=load(JSON.stringify(data)).goals();
  assert.deepEqual(Array.from(goals,g=>g.goal),[5,50,15,25,9,300]);
  assert.ok(goals.every(g=>g.count===g.goal));
});
