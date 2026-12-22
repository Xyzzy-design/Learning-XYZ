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
  vm.runInContext(fs.readFileSync('js/features/gems.js','utf8'),ctx);
  vm.runInContext(fs.readFileSync('js/games/island-projects.js','utf8'),ctx);
  const code=fs.readFileSync('js/games/arcade.js','utf8')
    .replace(/const clockDay=.*?;\n/,'const clockDay=()=>"'+day+'";\n')
    .replace('  return {testing,open',`
      draw=render=()=>{};
      function attach(w) {
        return session={w,snapshot:AppStore.getItem(key),limit:600000,since:0,clock:{},
          visited:new Set([w.pet]),focus:w.pet,mode:'Build',tool:'w',undo:[],redo:[]};
      }
      return {saveWorld,materials,gridFor,route,visit,matches,load,missions,build,replay,expand,attach,testing,open`);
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

test('Every plan uses unlocked blocks, survives reload, and pays once even with undo and redo',()=>{
  for(let id=0;id<10;id++) {
    const seed=legacy();seed.pet=63;
    const {api,ctx,open}=setup(seed),p=vm.runInContext('IslandProjects',ctx);
    let s=open();
    s.w.guide=p.suggest(s.w,id);
    assert.ok(s.w.guide);
    for(let turn=0;s.w.guide && turn<9;turn++) {
      const cells=p.targets(s.w.board,id,s.w.guide.start);
      for(const c of cells) for(const k of c.want) assert.ok(api.materials[k][4]<=p.plans[id].rank);
      api.build(s,cells.map(c=>c.i));
      if(s.w.guide) s=open();
    }
    assert.equal(s.w.guide,null);
    assert.ok(s.w.wins.includes(18+id));
    const balance=s.w.shop.balance;
    api.replay(s,false);
    s.w.guide=p.suggest(s.w,id);
    api.replay(s,true);
    assert.equal(s.w.guide,null);
    assert.equal(open().w.shop.balance,balance);
  }
});
test('Slots share unlocks and charges while preserving independent layouts and protecting the active island',()=>{
  const {api,ctx,open}=setup(legacy()),p=vm.runInContext('IslandProjects',ctx);
  const s=open(),w=s.w;
  assert.throws(()=>p.manage(openFresh(),'create',0,'Locked',0));
  function openFresh(){return {...w,wins:[],others:[]};}
  api.expand(s);
  const balance=w.shop.balance;
  p.manage(w,'copy',0,'Copy',balance);
  w.board[0]='w';assert.equal(w.others[0].board[0],'');
  assert.throws(()=>p.manage(w,'create',0,'Cove',99));
  p.manage(w,'create',0,'Cove',balance);
  p.manage(w,'visit',2);
  api.saveWorld(s);api.expand(s);
  assert.equal(w.shop.balance,balance-100);
  assert.equal(w.board.length,100);
  assert.equal(w.others[1].board[0],'w');
  assert.throws(()=>p.manage(w,'delete',0));
  p.manage(w,'delete',1);
  p.manage(w,'create',0,'New',0);
  api.saveWorld(s);
  assert.equal(open().w.shop.balance,balance-100);
  assert.equal(open().w.name,'Cove');
  assert.equal(open().w.others.length,2);
  assert.throws(()=>api.saveWorld({...s,snapshot:null}));
});
test('Treasure discoveries pay once across copies, expansion and reload',()=>{
  const {api,ctx,open}=setup(legacy()),p=vm.runInContext('IslandProjects',ctx);
  const s=open(),w=s.w;
  for(let i=0;i<64;i++){w.pet=i;p.discover(w);}
  api.saveWorld(s);
  assert.equal(open().w.shop.balance,408);
  p.manage(w,'copy',0,'Copy',408);p.manage(w,'visit',1);
  api.expand(s);p.discover(w);
  assert.equal(open().w.explored.length,48);
  assert.equal(p.treasures(w).length,8);
});
test('Ten new educational goals check exact patterns and distinct visits',()=>{
  const {api,ctx}=setup(legacy()),p=vm.runInContext('IslandProjects',ctx);
  const patterns=[p.plans[2].tiles,['ssss','sggs','sggs','ssss'],['wsgwsg'],
    [['s','ss','sss','ssss']],[['bbbb','a','bbbb']],['agag','gaga'],['vdrlrdv'],
    [['dr','g','dr','g','dr']],[],p.plans[7].tiles];
  patterns.forEach((rows,id)=>{
    const board=Array(64).fill(''),visited=new Set();
    rows.forEach((row,y)=>[...row].forEach((tile,x)=>{
      board[8*y+x]=tile;
      if(tile==='g') visited.add(8*y+x);
    }));
    if(id===8) for(let i=0;i<20;i++) visited.add(i);
    const check=api.missions[id+8][2];
    assert.equal(check(board,visited),true,api.missions[id+8][0]);
    if(id>=8) visited.delete(0);
    else board[0]='';
    assert.equal(check(board,visited),false,api.missions[id+8][0]);
  });
});
test('Centered coordinates survive expansion and a second layout can use paid land for free',()=>{
  const {api,ctx,open}=setup(legacy()),p=vm.runInContext('IslandProjects',ctx);
  const s=open(),w=s.w;
  p.manage(w,'copy',0,'Garden',400);
  p.discover(w);
  for(let i=0;i<4;i++) {api.expand(s);p.discover(w);}
  assert.equal(w.shop.balance,100);assert.equal(w.explored.length,1);
  p.manage(w,'visit',1);
  for(let i=0;i<4;i++) api.expand(s);
  assert.equal(open().w.board.length,256);
  assert.equal(open().w.shop.balance,100);
});
