'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const dash=vm.runInNewContext(fs.readFileSync('js/games/dash.js','utf8')+';DragonDash');
function game() {
  const stats={best:0,meters:0,gems:0};
  const run=dash.fresh(stats,0),events=[];
  const advance=frames=>{
    for(let i=0;i<frames;i++) dash.step(run,stats,1/120,e=>events.push(e));
  };
  return {stats,run,events,advance};
}
test('Two jumps per landing, with bounded height',()=>{
  const {run,advance}=game();
  assert.ok(dash.jump(run));advance(25);
  assert.ok(dash.jump(run));assert.ok(!dash.jump(run));
  advance(40);assert.ok(run.height<=217 && run.height>100);
  advance(100);assert.equal(run.height,0);assert.ok(dash.jump(run));
});
test('Crashes stop distance, jumping clears the first obstacle and collects gems',()=>{
  const fall=game();fall.advance(300);
  assert.ok(fall.run.over);const best=fall.stats.best;
  fall.advance(100);assert.equal(fall.stats.meters,best);
  const clear=game();clear.advance(182);dash.jump(clear.run);clear.advance(110);
  assert.ok(!clear.run.over && clear.stats.gems>0 && clear.stats.best>best);
});
test('Bubble protects once, magnet attracts, flight and turbo protect temporarily',()=>{
  for(const type of ['shield','magnet','boost','flight']) {
    const {run,advance,events,stats}=game();
    run.items=[{x:145,y:32,type}];advance(1);assert.ok(events.includes(type));
    if(type==='magnet') {
      run.items=[{x:240,y:171,type:'gem'}];advance(35);assert.equal(stats.gems,1);
    } else {
      run.items=[{x:145,y:0,type:'rock'}];advance(1);
      assert.ok(!run.over);
      if(type==='shield') {assert.ok(!run.shield);assert.ok(events.includes('pop'));}
    }
    run.next=10000;run.items=[];advance(1100);
    assert.ok(!run[type]&&!run.safe);
    run.items=[{x:145,y:0,type:'pool'}];advance(1);assert.ok(run.over);
  }
});
test('All worlds unlock by cumulative distance, including across retries',()=>{
  for(const [i,at] of [500,1000,2000,3000].entries()){
    const {stats,advance,run,events}=game();
    stats.meters=at-1;run.start=at-1;
    assert.equal(dash.unlocked(stats.meters),i);advance(10);
    assert.equal(run.world,i+1);assert.equal(events.filter(e=>e==='world').length,1);
    assert.ok(stats.meters>=at && stats.best<at);
  }
});
test('Slide clears branches and falling snow. A downward swipe also ends a jump early',()=>{
  for(const type of ['branch','snow']) {
    const standing=game(),sliding=game();
    for(const g of [standing,sliding]) g.run.items=[{x:145,y:0,type}];
    dash.slide(sliding.run);standing.advance(1);sliding.advance(1);
    assert.ok(standing.run.over && !sliding.run.over);
  }
  const g=game();dash.jump(g.run);g.advance(30);dash.slide(g.run);g.advance(16);
  assert.equal(g.run.height,0);assert.ok(g.run.slide>0);
});
test('World obstacles, springboards, moving platforms and gravity gates',()=>{
  for(const type of ['log','gap','ice','tumble','platform']) {
    const g=game();g.run.items=[{type,x:145,y:0}];g.advance(1);
    assert.equal(g.run.over,true,type);
    const high=game();high.run.height=120;high.run.items=[{type,x:145,y:0}];high.advance(1);
    assert.equal(high.run.over,false,type);
  }
  const g=game();g.run.items=[{type:'mushroom',x:145,y:0}];g.advance(4);
  assert.ok(g.run.velocity>600);
  g.run.items=[{type:'gravity',x:145,y:0}];g.advance(1);assert.ok(g.run.low>0);
  const moving=game();moving.run.items=[{type:'platform',x:145,y:0}];moving.run.height=57;moving.advance(3);
  assert.equal(moving.run.height,moving.run.items[0].y);
});
test('All five gem values pay the mode multiplier, carrying fractions across runs',()=>{
  for(const [mode,mult] of [[0,1],[1,1.5],[2,2]]) {
    const stats={meters:0,best:0,gems:0};
    for(let i=0;i<2;i++){
      const run=dash.fresh(stats,0,mode);
      run.items=[1,3,5,10,25].map(value=>({type:'gem',x:145,y:32,value}));
      dash.step(run,stats,1/120,()=>{});
      assert.equal(run.gems-run.extra,44*mult);assert.equal(run.extra,1);
      run.items=[{type:'gem',x:145,y:32,value:1}];
      dash.step(run,stats,1/120,()=>{});
    }
    assert.equal(stats.gems,90*mult+2);
  }
});
test('Modes use the stated unlock distances, higher speeds and closer patterns',()=>{
  const runs=[0,1,2].map(i=>{
    const g=game();g.run.mode=i;g.advance(100);return g.run;
  });
  assert.deepEqual(Array.from(dash.modes,m=>m.at),[0,500,2000]);
  assert.ok(runs[0].scroll<runs[1].scroll&&runs[1].scroll<runs[2].scroll);
  assert.ok(dash.modes[0].spacing>dash.modes[1].spacing&&dash.modes[1].spacing>dash.modes[2].spacing);
});

test('Pace follows run distance in all modes, ramps over three seconds and stops at 150%',()=>{
  for(let mode=0;mode<3;mode++){
    const g=game(),r=g.run;
    r.mode=mode;r.next=1e7;r.time=999;g.stats.meters=9000;
    g.advance(120);
    assert.equal(r.pace,1);
    assert.ok(Math.abs(r.scroll-dash.modes[mode].base)<.001);
    for(let km=1;km<=9;km++){
      const before=r.pace;
      while(r.meters<km*1000)g.advance(1);
      assert.equal(r.pace,before);
      const target=Math.min(1.5,1+.08*km);
      g.advance(180);assert.ok(Math.abs(r.pace-(before+target)/2)<.0001);
      g.advance(180);assert.ok(Math.abs(r.pace-target)<.0001);
    }
    assert.equal(g.events.filter(e=>e==='speed').length,7);
    assert.equal(dash.fresh(g.stats,0,mode).pace,1);
  }
});
test('Combo tiers are flat, repeat at 30 and end on one missed gem without losing earnings',()=>{
  for(let mode=0;mode<3;mode++){
    const g=game(),r=g.run;r.mode=mode;r.next=1e6;
    const gem=(x=145)=>{r.items=[{type:'gem',x,y:32,value:1}];g.advance(1);};
    for(let n=1;n<=60;n++){
      gem();
      assert.equal(r.bonus,({5:1,10:2,20:5,30:10})[(n-1)%30+1]||0);
    }
    assert.equal(r.extra,36);assert.equal(r.gems,60*dash.modes[mode].mult+36);
    const sum=r.gems;
    gem(80);assert.equal(r.combo,0);assert.equal(g.stats.gems,sum);
    gem();assert.equal(r.combo,1);assert.equal(r.longest,60);
    assert.equal(g.stats.records[mode].combo,60);
    assert.equal(dash.fresh(g.stats,0,mode).combo,0);
  }
});
test('Old best survives migration, per-mode bests persist and crossing a record fires once',()=>{
  let stats={meters:8000,best:2200,gems:99};
  for(const mode of [2,0,1]){
    const r=dash.fresh(stats,0,mode);r.next=1e6;
    assert.equal(r.previous.meters,0);
    r.items=[{type:'gem',x:145,y:32,value:10}];
    for(let i=0;i<120;i++)dash.step(r,stats,1/120,()=>{});
    stats=JSON.parse(JSON.stringify(stats));
    const again=dash.fresh(stats,0,mode);again.next=1e6;
    assert.equal(again.previous.meters,r.meters);
    assert.equal(again.previous.gems,10*dash.modes[mode].mult);
    let passed=0;
    for(let i=0;i<240;i++)dash.step(again,stats,1/120,e=>{if(e==='record')passed++;});
    assert.equal(passed,1);assert.equal(stats.records[mode].combo,1);
    assert.equal(stats.records[mode].gems,r.gems);
  }
  assert.equal(stats.best,2200);assert.equal(stats.gems,144);
});
test('Max-speed Turbo stays bounded, Magnet reaches high gems, Flight guides gems and lands safely',()=>{
  const g=game(),r=g.run;
  Object.assign(r,{mode:2,meters:8000,scroll:64000,pace:1.5,tier:7,next:1e6,boost:5,magnet:2});
  r.items=[{x:368,y:232,type:'gem'},{x:420,y:0,type:'rock'}];
  g.advance(120);assert.equal(r.scroll,64720);assert.equal(r.gems,2);assert.ok(!r.over);
  r.magnet=0;r.flight=2;
  r.items=[{x:810,y:19,type:'gem'},{x:820,y:0,type:'branch'}];
  g.advance(120);assert.equal(r.gems,4);assert.ok(r.height>90);
  g.advance(118);assert.ok(r.height<25 && r.safe>0);
  g.advance(120);assert.equal(r.height,0);assert.ok(!r.over);
});
test('Gem shop reconciles combo deposits exactly once after repeat saves and retries',()=>{
  const shop=vm.runInNewContext(fs.readFileSync('js/features/gems.js','utf8')+';GemShop');
  const w={dash:{meters:0,gems:50,best:0}};shop.prepare(w,50);
  for(let i=1;i<=2;i++){
    const r=dash.fresh(w.dash,0,1);
    for(let n=0;n<5;n++){
      r.items=[{type:'gem',x:145,y:32,value:1}];
      dash.step(r,w.dash,1/120,()=>{});
      shop.record(w,w.dash.gems,'Dragon Dash',i);
      shop.record(w,w.dash.gems,'Dragon Dash',i);
    }
  }
  assert.equal(w.shop.balance,67);assert.equal(w.shop.rows.length,3);
  assert.equal(shop.prepare(JSON.parse(JSON.stringify(w)),67).balance,67);
});
test('A timed jump and slide strategy clears 8 km in all 15 world and difficulty combinations',()=>{
  // Seed only the spacing randomness. Use normal controls, collisions and pickups.
  let seed=21;
  const math=Object.create(Math);
  math.random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const course=vm.runInNewContext(fs.readFileSync('js/games/dash.js','utf8')+';DragonDash',{Math:math});
  const jumps=new Set(['rock','ice','tumble','log','pool','gap','platform','fence','roots','cactus','crystals','meteor']);
  for(let mode=0;mode<3;mode++) for(let world=0;world<5;world++){
    const stats={meters:6000,gems:0,best:0},r=course.fresh(stats,world,mode);
    const handled=new WeakSet();
    for(let i=0;i<40000 && !r.over && r.meters<8000;i++){
      const speed=course.modes[mode].base*r.pace;
      for(const item of r.items){
        const gap=item.x-145;
        if(gap<0 || handled.has(item)) continue;
        if(['branch','snow','kite','vine','vulture','icicles','drone'].includes(item.type) && gap<speed*.3) course.slide(r);
        else if(jumps.has(item.type) && gap<speed*.36) course.jump(r);
        else continue;
        handled.add(item);
      }
      course.step(r,stats,1/120,()=>{});
    }
    assert.equal(r.meters,8000,'mode '+mode+' world '+world+' hit '+r.crash);
    assert.equal(r.pace,1.5);
    assert.equal(stats.gems,r.gems);
    assert.ok(r.extra>0 || r.longest<5);
  }
});
test('Bubble absorbs just one collision even with two obstacles in the same frame',()=>{
  const g=game();
  g.run.shield=true;
  g.run.items=[{type:'rock',x:145,y:0},{type:'log',x:145,y:0}];
  g.advance(1);
  assert.deepEqual(g.events,['pop','crash']);
  assert.equal(g.run.safe,0);assert.equal(g.run.crash,'log');
});
test('Only one bubble opportunity every 32 primary obstacles, with no stacking',()=>{
  const slots=[];
  for(let n=0;n<96;n++){
    const g=game();g.run.pattern=n;g.advance(1);
    if(g.run.items.some(i=>i.type==='shield'))slots.push(n);
  }
  assert.deepEqual(slots,[17,49,81]);
  const g=game();g.run.pattern=17;g.run.shield=true;g.advance(1);
  assert.ok(!g.run.items.some(i=>i.type==='shield'));
});
test('Each world spawns its new jump and slide barriers and enforces the correct actions',()=>{
  for(const [world,[up,down]] of [['fence','kite'],['roots','vine'],['cactus','vulture'],['crystals','icicles'],['meteor','drone']].entries()){
    for(const type of [up,down]){
      for(let mode=0;mode<3;mode++){
        const seen=new Set();
        for(let n=0;n<25;n++){
          const g=game();g.run.world=world;g.run.mode=mode;g.run.pattern=n;g.advance(1);
          for(const item of g.run.items)seen.add(item.type);
        }
        assert.ok(seen.has(type));
      }
      for(const action of ['stand','slide','jump']){
        const g=game();g.run.items=[{type,x:145,y:0}];
        if(action==='slide')dash.slide(g.run);
        if(action==='jump')g.run.height=120;
        g.advance(1);assert.equal(g.run.over,action!==(type===up?'jump':'slide'),type+' '+action);
      }
    }
  }
});
