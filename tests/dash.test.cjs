'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const dash=vm.runInNewContext(fs.readFileSync('dash.js','utf8')+';DragonDash');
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
      assert.equal(run.gems,44*mult);
      run.items=[{type:'gem',x:145,y:32,value:1}];
      dash.step(run,stats,1/120,()=>{});
    }
    assert.equal(stats.gems,90*mult);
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
