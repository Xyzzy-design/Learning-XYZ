'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const key='learningPlayground.rewards.v1';
const petKey='learningPlayground.pet.v1';
function setup(earned=240,store=new Map()) {
  const quiet={warn(){}};
  const ctx=vm.createContext({
    AppStore:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    navigator:{locks:{request:async(name,fn)=>fn()}},
    practiceTotals:()=>[earned,0,0,0,0],mathChallenges:()=>[],G:null,
    CodingSubject:{},PuzzleJig:{},console:quiet,$:()=>({}),toast(){},
    window:{addEventListener(){}},document:{addEventListener(){}},
    challenge:(name,icon,desc,count,goal)=>({name,count,goal})
  });
  for(const name of ['js/features/pet.js','js/features/rewards.js','js/features/gems.js','js/games/island-projects.js','js/games/arcade.js']) vm.runInContext(fs.readFileSync(name,'utf8'),ctx,{filename:name});
  const api=vm.runInContext(`Pet.init({getEarnings:()=>practiceTotals()[0]+Rewards.bonus-Rewards.arcadeSpent});
    Rewards.init();({Pet,Rewards,Arcade})`,ctx);
  return {...api,store,journal:()=>JSON.parse(store.get(key))};
}
test('An existing pet and pre-arcade wallet retain their balance across unlock and reload',async()=>{
  const records=new Map([[petKey,JSON.stringify({version:1,species:'cat',name:'Pip',spent:10,growth:2,
    inventory:{outfits:[],decor:[]},equipped:{outfit:null,decor:null}})]]);
  const {Rewards,Pet,journal}=setup(160,records);
  assert.equal(Pet.availableStars,150);
  assert.equal(await Rewards.buyArcade(false,Rewards.arcade.day,0),'');
  assert.equal(Pet.availableStars,0);
  assert.equal(journal().spent,160);
  assert.equal(journal().rows[0][3],150);
  const next=setup(160,records);
  assert.equal(next.Rewards.arcade.owned,true);
  assert.equal(next.Pet.availableStars,0);
  assert.equal(next.Pet.state.growth,5); // Same stage on the new scale.
  assert.equal(next.Pet.state.spent,10);
  assert.ok(await next.Rewards.buyArcade(false,Rewards.arcade.day,0));
  assert.ok(await next.Rewards.buyArcade(true,Rewards.arcade.day,0));
  assert.equal(journal().spent,160);
});
test('Underfunded requests and failed storage writes cannot unlock the island',async()=>{
  const poor=setup(149);
  assert.ok(await poor.Rewards.buyArcade(false,poor.Rewards.arcade.day,0));
  assert.equal(poor.journal().spent,0);
  const full=setup();
  full.store.set=()=>{throw Error('No space');};
  assert.ok(await full.Rewards.buyArcade(false,full.Rewards.arcade.day,0));
  assert.equal(full.Rewards.arcade.owned,false);
  assert.equal(full.journal().spent,0);
});
test('A repeated purchase and stale time requests cannot charge twice. Midnight keeps lifetime costs',async()=>{
  const {Rewards,Pet,journal}=setup();
  const day=Rewards.arcade.day;
  const buy=(extra,n)=>Rewards.buyArcade(extra,day,n);
  assert.equal(await buy(false,0),'');
  assert.ok(await buy(false,0));
  assert.equal(await buy(true,0),'');
  assert.ok(await buy(true,0));
  assert.equal(await buy(true,1),'');
  assert.ok(await buy(true,2));
  assert.equal(Pet.availableStars,30);
  const tomorrow=new Date();
  tomorrow.setDate(tomorrow.getDate()+1);
  Rewards.sync(null,tomorrow);
  assert.equal(Rewards.arcade.extra,0);
  assert.equal(Rewards.arcade.owned,true);
  assert.equal(journal().spent,210);
  assert.equal(journal().rows.filter(row=>row[1]==='Spent').length,3);
  assert.equal(Pet.availableStars,30);
});
test('Badges read saved milestones without paying learning stars',async()=>{
  const {Arcade,Rewards,Pet,store}=setup();
  await Rewards.buyArcade(false,Rewards.arcade.day,0);
  store.set('learningPlayground.island.v1',JSON.stringify({version:1,day:Rewards.arcade.day,used:4200,
    board:Array(64).fill(''),wins:[0,1,2,3,4,5,6,7],pet:1,skies:[0,1,2],sky:2}));
  assert.ok(Arcade.badges().every(g=>g.count===g.goal));
  Rewards.sync();
  assert.equal(Pet.availableStars,90);
  store.set('learningPlayground.island.v1','invalid');
  assert.equal(Arcade.badges().filter(g=>g.count===g.goal).length,1);
  assert.equal(Pet.availableStars,90);
});

test('Buying Dash first keeps the island locked and charges exactly once per game',async()=>{
  const {store,Rewards,Pet,journal}=setup(400);
  const buy=id=>Rewards.buyArcade(false,Rewards.arcade.day,0,id);
  assert.equal(await buy('dash'),'');
  assert.equal(Rewards.arcade.owned,false);
  assert.equal(Rewards.arcade.dash,true);
  assert.ok(await buy('dash'));
  assert.equal(Pet.availableStars,250);
  assert.equal(await buy('island'),'');
  assert.equal(await Rewards.buyArcade(true,Rewards.arcade.day,0,'dash'),'');
  const again=setup(400,store);
  assert.ok(again.Rewards.arcade.owned && again.Rewards.arcade.dash);
  assert.equal(again.Rewards.arcade.extra,1);
  assert.equal(again.Pet.availableStars,70);
  assert.equal(journal().spent,330);
});
test('Legacy island ownership remains paid before and after adding Dash',async()=>{
  const {Rewards,store}=setup(330);
  await Rewards.buyArcade(false,Rewards.arcade.day,0);
  const legacy=JSON.parse(store.get(key));delete legacy.arcade.island;
  store.set(key,JSON.stringify(legacy));
  const restored=setup(330,store);
  assert.equal(restored.Rewards.arcade.owned,true);
  assert.equal(restored.Rewards.arcade.dash,false);
  assert.equal(restored.Pet.availableStars,180);
  await restored.Rewards.buyArcade(false,Rewards.arcade.day,0,'dash');
  assert.equal(restored.Pet.availableStars,30);
  assert.equal(restored.Rewards.arcade.owned,true);
});
