'use strict';
// Run from the repository root with node --test tests/coach.test.cjs.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=file=>fs.readFileSync(file,'utf8');
const key='learningPlayground.coach.v1';
function app(store=new Map()) {
  const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const context=vm.createContext({AppStore:storage,
    el:(tag,props,...children)=>({tag,props,children}),
    S:{level:1},ri:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),
    pick:items=>items[Math.floor(Math.random()*items.length)],shuffle:items=>items});
  for (const file of ['js/subjects/interactive.js','js/subjects/math-lab.js','js/subjects/math.js','js/subjects/coding-lab.js','js/subjects/coding.js','js/features/coach.js','js/features/activities.js','js/core/backup.js']) {
    vm.runInContext(source(file),context,{filename:file});
  }
  return vm.runInContext('({Coach,Activities,CodingSubject,makeRound,Backup,GEN})',context);
}
test('Recommendations wait for evidence, use the last ten answers and respect level limits',()=>{
  const {Coach,makeRound}=app();
  const question=makeRound('sub',2)[0];
  const answer=(level,solo)=>Coach.math(question,level,solo,0);
  for(let i=0;i<4;i++)answer(2,true);
  assert.equal(Coach.stats('sub').target,2);
  answer(2,true);
  assert.equal(Coach.stats('sub').target,3);
  for(let i=0;i<5;i++)answer(2,false);
  assert.equal(Coach.stats('sub').target,1);
  for(let i=0;i<9;i++)answer(2,true);
  assert.equal(Coach.stats('sub').wins,9);
  assert.equal(Coach.stats('sub').n,10);
  assert.equal(Coach.stats('sub').target,3);
  for(let i=0;i<5;i++)answer(4,true);
  assert.equal(Coach.stats('sub').target,4);
  for(let i=0;i<5;i++)answer(1,false);
  assert.equal(Coach.stats('sub').target,1);
});
test('Review entries survive restart, deduplicate, and clear only on independent success',()=>{
  const store=new Map();
  const {Coach,CodingSubject,makeRound,Backup}=app(store);
  const problem=makeRound('frac',1)[0], task=CodingSubject.bank[0];
  Coach.math(problem,1,false,0);
  Coach.math(problem,1,false,0);
  Coach.coding(task,'hint');
  assert.equal(Coach.pending,2);
  const saved=JSON.parse(store.get(key));
  assert.equal(saved.queue[0].problem.visual.shaded,problem.visual.shaded);
  const file=Backup.buildFile({length:1,key:()=>key,getItem:k=>store.get(k)});
  const other=new Map(Object.entries(Backup.parseFile(file).data));
  const restored=app(other).Coach;
  assert.equal(restored.pending,2);
  restored.coding(task,'retry');
  assert.equal(restored.pending,2);
  restored.coding(task,'solo');
  restored.math(problem,1,true);
  assert.equal(app(other).Coach.pending,0);
  assert.equal(restored.stats('robot').wins,1);
});
test('Every skill and level has valid tasks and worked steps',()=>{
  const {Coach,CodingSubject,makeRound,GEN}=app();
  const check=p=>{
    const explanation=JSON.stringify(Coach.explanation(p));
    assert.doesNotMatch(explanation,/NaN|undefined|Infinity/);
    assert.ok(explanation.includes('Show the steps'));
  };
  for (let level=1;level<=4;level++) {
    for (const key of Object.keys(GEN)) for(const q of makeRound(key,level)) check(q);
    for (const id of Object.keys(CodingSubject.activities)) {
      const tasks=CodingSubject.bank.filter(q=>q.level===level&&q.family===id);
      assert.ok(tasks.length>=5);
      tasks.forEach(check);
    }
  }
});
test('Review storage is bounded and unknown exercise IDs are ignored',()=>{
  const store=new Map(),{Coach,CodingSubject}=app(store);
  for(const task of CodingSubject.bank) Coach.coding(task,'retry');
  assert.equal(Coach.pending,60);
  const saved=JSON.parse(store.get(key));
  saved.queue[0].code='retired-activity';
  store.set(key,JSON.stringify(saved));
  assert.equal(app(store).Coach.pending,59);
});
test('Offline shell contains all scripts and styles referenced by the page',()=>{
  const cache=new Set([...source('service-worker.js').matchAll(/'\.\/([^']+)'/g)].map(m=>m[1]));
  for (const path of cache) assert.ok(fs.existsSync(path.split('?')[0]),path);
  for(const [,file] of source('index.html').matchAll(/(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) assert.ok(cache.has(file),file);
});

test('My Plan groups every tracked skill once with four learning objectives',()=>{
  const {Coach,Activities,CodingSubject}=app();
  const seen=new Set();
  for(const subject of [0,1]){
    const categories=Coach.categories(subject);
    for(const {label,skills,count} of categories){
      assert.equal(count,0);
      for(const id of skills){
        assert.equal(Activities.rows[id][1],label);
        assert.equal(Object.hasOwn(CodingSubject.activities,id),Boolean(subject));
        assert.ok(!seen.has(id));
        seen.add(id);
        for(let level=1;level<=4;level++)assert.ok(Activities.objective(id,level));
      }
    }
  }
  assert.deepEqual(seen,new Set(Object.keys(Coach.names)));
});

test('My Plan counts a skill once across mastered levels and keeps saved practice intact',()=>{
  const store=new Map(),{Coach,Activities,makeRound}=app(store);
  Activities.put('fav-add',true);
  for(const level of [1,2])for(const p of makeRound('add',level,5))Coach.math(p,level,true);
  Coach.math(makeRound('sub',1,1)[0],1,false,999);
  const restored=app(store),before=[...store];
  const arithmetic=restored.Coach.categories(0).find(group=>group.skills.includes('add'));
  assert.equal(arithmetic.count,1);
  assert.equal(restored.Coach.pending,1);
  assert.equal(restored.Activities.read()['fav-add'],true);
  assert.deepEqual([...store],before);
});
