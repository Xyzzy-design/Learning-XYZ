'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=name=>fs.readFileSync(name,'utf8');
function setup(){
  const store=new Map([['learningPlayground.island.v1','existing island']]);
  const ctx=vm.createContext({AppStore:{get length(){return store.size;},key:i=>[...store.keys()][i],getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},S:{level:3}});
  for(const file of ['js/subjects/interactive.js','js/subjects/math-lab.js','js/subjects/coding-lab.js','js/subjects/coding.js','js/subjects/math.js','js/features/activities.js','js/features/guide.js'])vm.runInContext(source(file),ctx);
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

test('V55 defaults to hidden grades on a fresh install and respects a later choice',()=>{
  const {Activities:a,store}=setup();
  store.clear();
  store.set('unrelated.app','unrelated');
  a.initializePreferences();
  assert.equal(a.showGrades(),false);
  a.put('showGrades',true);
  a.initializePreferences();
  assert.equal(a.showGrades(),true);
  assert.equal(store.get('unrelated.app'),'unrelated');
});

test('V54 records keep visible guidance and are untouched on initialization',()=>{
  const {Activities:a,store}=setup();
  a.remember('mul',3);
  for(const k of ['fav-jig','fav-tables','fav-robot','fav-mul','demo-add'])a.put(k,true);
  const before=[...store.entries()];
  a.initializePreferences();
  assert.deepEqual([...store.entries()],before);
  assert.equal(a.showGrades(),true);
  const previous=a.read();
  a.put('showGrades',false);
  a.initializePreferences();
  assert.equal(a.showGrades(),false);
  assert.deepEqual({...a.read()},{...previous,showGrades:false});
  assert.equal(store.get('learningPlayground.island.v1'),'existing island');
});

test('grade updates change the label in place without changing level or reward text',()=>{
  const {Activities:a}=setup(),events={};
  a.remember('geometry',4);
  const label={dataset:{},addEventListener:(name,fn)=>events[name]=fn};
  assert.equal(a.labeled(label,'geometry',4,'Level 4',' · 10 stars'),label);
  assert.equal(label.textContent,'Level 4 · Grade 5 · 10 stars');
  a.put('showGrades',false);events.guidancechange();
  assert.equal(label.textContent,'Level 4 · 10 stars');
  assert.equal(a.level('geometry'),4);
  a.put('showGrades',true);events.guidancechange();
  assert.equal(label.textContent,'Level 4 · Grade 5 · 10 stars');
});
