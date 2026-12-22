'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const key='learningPlayground.coach.v1';
const ledger='learningPlayground.rewards.v1';
function boot(store=new Map(),sandbox=true) {
  const ctx=vm.createContext({
    AppStore:{sandbox,getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    S:JSON.parse(store.get('math')||'{"level":1,"stars":0,"petEarned":0}'),
    challenge:(name,icon,desc,n,goal)=>({name,count:Math.min(n,goal),goal}),
    PuzzleJig:{challenges:()=>[]},Pet:{readable:true,state:null},
    SND:{badge(){}},toast(){},console,$:()=>({}),save:()=>store.set('math',JSON.stringify(ctx.S))
  });
  for(const file of ['js/subjects/interactive.js','js/subjects/math-lab.js','js/subjects/coding-lab.js','js/subjects/coding.js','js/features/smart-stars.js','js/features/coach.js','js/features/rewards.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
  return vm.runInContext(`
    function practiceTotals(){return [S.petEarned,0,0,CodingSubject.state.petEarned,0]}
    function mathChallenges(){return []}
    CodingSubject.init({}); Rewards.init();
    ({S,Coach,SmartStars,CodingSubject,Rewards,save})`,ctx);
}
test('Legacy evidence sets a permanent skill floor without paying old mastery',()=>{
  const store=new Map([[key,JSON.stringify({version:1,skills:{add:{level:2,levels:{2:[1,1,1,1,1]}}}})]]);
  const {Coach,SmartStars:s,Rewards}=boot(store,false);
  assert.equal(Rewards.bonus,0);
  assert.deepEqual([1,2,3,4].map(l=>s.preview(s.plan('add',l))),[2,5,10,15]);
  for(let i=0;i<12;i++)Coach.math({op:'add',text:'1+1',ans:2},1,false,3);
  assert.equal(boot(store).SmartStars.targetFor('add'),3);
  assert.equal(s.targetFor('sub'),1);
  assert.throws(()=>s.test('add',3,2));
  assert.throws(()=>Coach.testReview());
});
test('Partial rounds, switching skills and reloads preserve all five factors and half-cent carry',()=>{
  const store=new Map();
  boot(store).Coach.testMastery('add',1);
  for(let i=0;i<50;i++){
    const {SmartStars:s,save,S}=boot(store);
    const p=s.plan('add',1);
    const before=S.stars;
    assert.equal(s.preview(p,1),s.credit(p));
    assert.equal(s.credit(p),0);
    assert.ok(S.stars-before<=1);
    s.credit(s.plan('sub',1));
    save();
    if(i%10===9)assert.equal(S.stars-i-1,[5,8,11,12,13][Math.floor(i/10)]);
  }
  const {S}=boot(store);
  assert.equal(S.smartStars['add-1'].carry,0);
  assert.equal(S.stars,S.petEarned);
});
test('A restarted question cannot earn twice, with or without a retry',()=>{
  for(const solo of [true,false]){
    const store=new Map();
    for(let i=0;i<2;i++){
      const {SmartStars:s,Coach,save}=boot(store);
      const q={op:'add',text:'2 + 2',ans:4,reward:s.plan('add',1)};
      Coach.math(q,1,solo,solo?4:3);
      assert.equal(s.credit(q.reward),1-i);
      save();
    }
  }
});
test('Coding uses six-answer blocks, shares credit with short lessons and preserves fractions',()=>{
  const store=new Map();
  let a=boot(store);
  a.Coach.testMastery('digital',1);
  for(const n of [5,1,6]){
    a=boot(store);
    a.CodingSubject.earn(a.SmartStars.plan('digital',1),n,n);
  }
  const {CodingSubject:c,SmartStars:s}=boot(store);
  assert.equal(c.state.petEarned,5);
  assert.equal(c.state.smartStars['digital-1'].carry,25);
  assert.equal(s.preview(s.plan('digital',3)),9);
  assert.equal(s.preview(s.plan('digital',2)),6);
});
test('Real independent evidence pays four levels, all-level reward and badge exactly once',()=>{
  const store=new Map();
  const {Coach,Rewards}=boot(store);
  for(let level=1;level<=4;level++)
    for(let i=0;i<5;i++)Coach.math({op:'mul',text:i+' × 3',ans:i*3},level,true,i*3);
  Rewards.sync(); Rewards.sync();
  assert.equal(boot(store).Rewards.bonus,100);
  const w=JSON.parse(store.get(ledger));
  assert.equal(w.awards.length,6);
  assert.equal(w.rows.reduce((sum,row)=>sum+row[3],0),100);
});
test('Accuracy thresholds, distinct mixed skills, review and wallet reconciliation',()=>{
  const store=new Map();
  const {SmartStars:s,Coach,Rewards,save}=boot(store);
  const round=(level,solo)=>Coach.complete(Array(10).fill(s.plan('add',level)),solo);
  round(1,8);round(2,7);
  Coach.complete(Array(6).fill(s.plan('add',1)),6,true);
  assert.equal(Coach.milestones().length,0);
  const mixed=Object.keys(Coach.names).slice(0,6).map(id=>s.plan(id,1));
  for(let i=0;i<2;i++){
    round(1,9);round(2,8);Coach.testReview();Coach.complete(mixed,5,true);
    Rewards.sync();
  }
  assert.equal(Rewards.bonus,18);
  s.credit(s.plan('add',2),5);save();Rewards.sync();
  assert.equal(boot(store).Rewards.issue,'');
  const w=JSON.parse(store.get(ledger));
  assert.equal(w.totals[0],7);
  assert.match(w.rows[0][2],/Challenge/);
  assert.equal(w.rows.reduce((sum,row)=>sum+row[3],0),25);
});
