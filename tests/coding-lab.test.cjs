const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
for (const file of ['js/subjects/coding-lab.js','js/subjects/coding.js']) {
  vm.runInContext(fs.readFileSync(file,'utf8'),context);
}
const {lab,cs} = vm.runInContext('({lab:CodingLab,cs:CodingSubject})',context);
const tasks = lab.tasks();

test('every coding level offers six distinct challenges with stable review IDs',()=>{
  assert.equal(new Set(cs.bank.map(t=>t.id)).size,cs.bank.length);
  assert.deepEqual(tasks,lab.tasks());
  for (const family of Object.keys(cs.activities)) for(let level=1;level<=4;level++){
    const round=cs.selectTasks(family,level,6);
    assert.equal(new Set(round.map(t=>t.id)).size,6);
    assert.ok(round.every(t=>t.family===family && t.level===level && t.type!=='robot'));
  }
});

test('old robot and new lab results survive restore with earnings and wins',()=>{
  for(const family of ['robot','ai']){
    const taskIds=cs.bank.filter(t=>t.family===family && t.level===4 && t.type!=='route').slice(0,6).map(t=>t.id);
    const key=family+'-4';
    const result={family,level:4,total:6,taskIds,date:100,independent:6,supported:0};
    const state=cs.restore({version:1,stars:73,petEarned:42,done:{[key]:4},independentRounds:{[key]:3},results:{[key]:result},latest:{[family]:key}});
    assert.equal(state.results[key],result);
    assert.equal(state.latest[family],key);
    assert.equal(state.independentRounds[key],3);
    assert.equal(state.stars,73);
    assert.equal(state.petEarned,42);
  }
});

test('all routes have a working solution and reject invalid programs',()=>{
  for(const t of tasks.filter(t=>t.type==='route')){
    const result=lab.run(t,t.solution);
    assert.ok(result.ok,t.id+' '+result.error);
    assert.equal(result.frames.at(-1).count,t.gems.length);
    for(const invalid of [[],['W'],['end'],['x3','N'],['x2','end'],['x2','x2','N','end','end'],['?'],Array(25).fill('N')]){
      assert.ok(lab.run(t,invalid).error,t.id);
    }
  }
});

test('each debugging task starts broken and has exactly one correct replacement on its target line',()=>{
  for(const t of tasks.filter(t=>t.type==='bug')){
    const value=ops=>lab.machine(t.start,ops).at(-1);
    assert.notEqual(value(t.broken),t.target);
    const repairs=t.choices.filter(op=>value(t.broken.map((v,i)=>i===t.bad?op:v))===t.target);
    assert.equal(repairs.length,1,t.id);
    assert.deepEqual(repairs[0],t.ops[t.bad]);
  }
});

test('AI tests use unseen weights and can be solved with correctly labeled examples',()=>{
  for(const t of tasks.filter(t=>t.type==='ai')){
    const clean=t.examples.filter(e=>e.label===(e.x<t.cut?'Small':'Large'));
    assert.equal(t.examples.length-clean.length,Number(t.level===4));
    for(const p of t.tests){
      assert.ok(!t.examples.some(e=>e.x===p.x));
      assert.equal(lab.predict(clean,p.x),p.label,t.id);
    }
  }
});

test('chart, switch and sequence targets fit their controls',()=>{
  for(const t of tasks){
    if(t.type==='chart')assert.ok(t.counts.every(n=>Number.isInteger(n)&&n>=0&&n<=8));
    if(t.type==='bits')assert.equal(t.weights.reduce((n,w)=>n+(w&t.target),0),t.target);
    if(t.type==='order')assert.equal(new Set(t.order).size,t.order.length,t.id);
    if(t.type==='search'){
      assert.ok(t.values.includes(t.target));
      assert.ok(t.values.every((v,i)=>!i||t.values[i-1]<v));
    }
  }
});
