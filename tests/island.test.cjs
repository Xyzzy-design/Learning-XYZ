'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const key='learningPlayground.island.v1',day='2026-12-16';

// Exercise the actual island code in memory. Replace drawing only, leaving
// validation, edit history, session checks, the gem ledger and saves intact.
function setup(seed) {
  const store=new Map(seed?[[key,JSON.stringify(seed)]]:[]);
  const ctx=vm.createContext({
    AppStore:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    window:{addEventListener(){}},document:{addEventListener(){}},
    SND:{win(){},place(){},switch(){}},fmt:String,confirm:()=>true,performance:{now:()=>0}
  });
  vm.runInContext(fs.readFileSync('gems.js','utf8'),ctx);
  const code=fs.readFileSync('arcade.js','utf8')
    .replace(/const clockDay=.*?;\n/,'const clockDay=()=>"'+day+'";\n')
    .replace('  return {testing,open',`
      draw=render=()=>{};
      function attach(w) {
        return session={w,snapshot:AppStore.getItem(key),limit:600000,since:0,clock:{},
          visited:new Set([w.pet]),focus:w.pet,mode:'Build',tool:'w',undo:[],redo:[]};
      }
      return {gridFor,route,visit,matches,load,missions,build,replay,expand,attach,testing,open`);
  const api=vm.runInContext(code+';Arcade',ctx);
  const open=()=>api.attach(api.load(day));
  return {api,store,open,ctx};
}
function legacy() {
  return {version:1,day,board:Array(64).fill(''),pet:27,used:4070,wins:[0,1,2,3,4,5,6,7],
    skies:[0,1,2],sky:2,dash:{best:3400,meters:6000,gems:400,half:.5,records:[{meters:1100,combo:3,gems:42}]}};
}
test('All four expansions preserve every stack, position, visit, goal, sky, timer and Dash record after reload',()=>{
  const old=legacy();
  old.board=old.board.map((_,i)=>['','t','pw','dr','wwwwwwww','vr','f','l'][i%8]);
  old.board[27]='';
  const {api,open}=setup(old);
  let s=open();
  assert.equal(s.w.board.length,64);
  for(const [n,balance] of [[10,400],[12,400],[14,300],[16,100]]) {
    api.expand(s);
    const idx=i=>(Math.floor(i/8)+(n-8)/2)*n+i%8+(n-8)/2;
    assert(s.visited.has(idx(old.pet)));
    s=open();
    const w=s.w;
    assert.equal(w.pet,idx(old.pet));assert.equal(w.board.length,n*n);
    old.board.forEach((v,i)=>assert.equal(w.board[idx(i)],v));
    assert.equal(w.board.filter(Boolean).length,old.board.filter(Boolean).length);
    for(const k of ['used','wins','skies','sky','dash'])assert.equal(JSON.stringify(w[k]),JSON.stringify(old[k]));
    assert.equal(w.shop.balance,balance);
  }
  api.expand(s);
  assert.equal(open().w.shop.balance,100);
  assert.deepEqual(Array.from(s.w.shop.rows,r=>r[2]),[-200,-100,400]);
});
test('Expansion respects ranks, confirmation, available gems and the maximum size',()=>{
  const {api,open,ctx}=setup();
  const s=open();
  api.expand(s);assert.equal(s.w.board.length,64);
  s.w.wins=[0,1,2,3];api.expand(s);api.expand(s);assert.equal(s.w.board.length,100);
  s.w.wins.push(4,5,6,7);ctx.confirm=()=>false;api.expand(s);assert.equal(s.w.board.length,100);
  ctx.confirm=()=>true;api.expand(s);api.expand(s);
  assert.equal(open().w.board.length,144);assert.equal(open().w.shop.balance,8);
});
test('Brush revisits stack only once, skips pet, groups undo, and never pays a goal twice',()=>{
  const {api,open}=setup();
  const s=open();
  api.build(s,[0,1,2,1,3,0,27]);
  assert.equal(s.undo.length,1);assert.equal(s.w.board.join(''),'wwww');assert.equal(s.w.board[27],'');
  assert.equal(s.w.shop.balance,1);
  api.replay(s,false);assert.equal(s.w.board.join(''),'');
  api.replay(s,true);assert.equal(s.w.board.join(''),'wwww');
  api.replay(s,false);api.build(s,[0,1,2,3,4]);
  assert.equal(s.redo.length,0);assert.equal(s.w.shop.balance,1);
  s.tool='erase';api.build(s,[0,1,2,3,4]);assert.equal(s.w.board.join(''),'');
  api.replay(s,false);assert.equal(s.w.board.join(''),'wwwww');
});
test('Moves never overwrite a stack, history remaps after expansion, and a pet blocks unsafe undo',()=>{
  const w=legacy();w.board[0]='pw';w.board[1]='vr';
  const {api,open}=setup(w),s=open();
  s.tool='move';api.build(s,[0,1]);api.build(s,[0,27]);assert.equal(s.undo.length,0);
  api.build(s,[0]);api.build(s,[2]);assert.equal(s.w.board[2],'pw');
  api.expand(s);api.replay(s,false);assert.equal(s.w.board[11],'pw');
  api.expand(s);api.replay(s,true);assert.equal(s.w.board[28],'pw');
  s.w.pet=28;api.replay(s,false);assert.equal(s.w.board[28],'pw');assert.equal(s.undo.length,1);
});
test('Route, rotation, row edges and goals work on every supported grid',()=>{
  const {api}=setup();
  for(const n of [8,10,12,14,16]){
    const board=Array(n*n).fill(''),g=api.gridFor(board);
    for(let i=0;i<board.length;i++) assert.equal(g.rotate(g.rotate(i,1),3),i);
    assert.equal(api.route(board,n-1,n).length,n);
    board[n]='p';assert.equal(api.route(board,0,n),null);
    board[n]='pw';assert.equal(api.route(board,0,n).length,1);
    board.fill('');board.fill('w',n-2,n+2);assert.equal(api.missions[0][2](board),false);
    board.fill('w',n*n-4);assert.equal(api.missions[0][2](board),true);
    for(let i=n-5;i<n;i++)board.fill('p',i*n+n-5,(i+1)*n);
    assert.equal(api.missions[2][2](board),true);
  }
});
test('Invalid dimensions, pet positions and unbalanced records fail without replacing storage',()=>{
  for(const bad of [{board:Array(81).fill('')},{pet:64},{pet:-1},{shop:{balance:0}}]){
    const data={...legacy(),...bad},a=setup(data);
    assert.throws(a.open);assert.equal(a.store.get(key),JSON.stringify(data));
  }
});
test('Purchased objects survive move, erase, reuse, expansion and reload with no further costs',()=>{
  const {api,open,ctx}=setup(legacy());
  const s=open(),shop=vm.runInContext('GemShop',ctx);
  for(const [i,p] of shop.decor.entries()) {
    s.tool=p.id;api.build(s,[i]);assert.equal(s.w.board[i],'');
    shop.change(s.w,p.id,'buy');shop.record(s.w,400,p.name);
    api.build(s,[i]);assert.equal(s.w.board[i],p.id);
    s.tool='w';api.build(s,[i]);assert.equal(s.w.board[i],p.id);
  }
  s.tool='move';api.build(s,[9,10]);assert.equal(s.w.board[10],'J');
  s.tool='erase';api.build(s,[10]);assert.equal(s.w.board[10],'');
  s.tool='J';api.build(s,[9,10]);assert.equal(s.w.board[10],'J');
  api.expand(s);
  const next=open().w;
  assert.equal(next.shop.balance,30);
  assert.equal(next.board.filter(Boolean).join(''),'ABCDEFGHIJJ');
  assert.equal(next.shop.rows.length,11);
});
test('Explore chooses an accessible neighbor and leaves solid objects and high steps intact',()=>{
  const {api}=setup(),w=legacy();
  w.board[29]='H';w.board[28]='t';
  const {steps,motion}=api.visit(w,29);
  assert.equal(motion,'nap');assert.ok([21,30,37].includes(steps.at(-1)));
  assert.equal(api.route(w.board,27,29),null);
  for(const i of [21,30,37])w.board[i]='www';
  assert.equal(api.visit(w,29).steps,undefined);
  w.board[28]='pI';
  assert.equal(api.visit(w,28).motion,'cross');
  assert.deepEqual(Array.from(api.visit(w,28).steps),[28]);
});
test('Unowned and malformed decoration tiles never overwrite saved islands',()=>{
  for(const value of ['J','wJ','pA','Z']) {
    const w=legacy();w.board[0]=value;
    const {open,store}=setup(w);assert.throws(open);assert.equal(store.get(key),JSON.stringify(w));
  }
});
