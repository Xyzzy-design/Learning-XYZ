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
