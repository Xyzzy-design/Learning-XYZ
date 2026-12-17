'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=name=>fs.readFileSync(name,'utf8');
function setup(){
  const store=new Map([['learningPlayground.island.v1','existing island']]);
  const ctx=vm.createContext({AppStore:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},S:{level:3}});
  for(const file of ['subjects/interactive.js','subjects/math-lab.js','subjects/coding-lab.js','subjects/coding.js','subjects/math.js','activities.js','guide.js'])vm.runInContext(source(file),ctx);
  return {store,...vm.runInContext('({Activities,GAMES,CodingSubject})',ctx)};
}
test('Catalog covers both existing subjects with four grade hints for each leveled game',()=>{
  const {Activities:a,GAMES,CodingSubject}=setup();
  for(const [group,bank] of [['math',GAMES],['coding',CodingSubject.activities]]){
    for(const id of Object.keys(bank)){
      assert.equal(a.group(id),group);
      for(let i=1;i<=4;i++)assert.match(a.grade(id,i),/^Grade [345]$/);
      assert.ok(a.rows[id][3]&&a.rows[id][4]);
    }
  }
  assert.ok(a.rows.jig&&a.rows.tables);
});
test('Legacy defaults, explicit levels, favorites and tutorial completion are independent',()=>{
  const {Activities:a,store}=setup();
  assert.equal(a.level('add'),3);assert.equal(store.size,1);
  a.remember('add',4);a.remember('sub',1);a.remember('robot',2);
  a.put('fav-add',true);a.put('demo-robot',true);
  a.remember('add',5);a.remember('unknown',1);
  assert.equal(a.level('add'),4);assert.equal(a.level('sub'),1);assert.equal(a.level('mul'),3);
  assert.equal(a.level('robot'),2);assert.equal(a.read()['fav-add'],true);
  assert.equal(a.read()['demo-robot'],true);assert.equal(a.read()['level-unknown'],undefined);
  assert.equal(store.get('learningPlayground.island.v1'),'existing island');
});
test('Every versioned script and stylesheet is cached for offline use',()=>{
  const worker=source('service-worker.js');
  for(const [,asset] of source('index.html').matchAll(/(?:src|href)="([^"]+\.(?:css|js)\?v=\d+)"/g)){
    assert.ok(worker.includes("'./"+asset+"'"),asset);
  }
});
