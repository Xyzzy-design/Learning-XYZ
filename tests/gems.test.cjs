'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const shop=vm.runInNewContext(fs.readFileSync('js/features/gems.js','utf8')+';GemShop');
const reload=w=>JSON.parse(JSON.stringify(w));
test('Carry over 135 gems, preserve prior spending, and reject duplicate and unaffordable charges',()=>{
  const w={skies:[0,1,2],sky:1,dash:{gems:135}};
  shop.prepare(w,135);
  assert.deepEqual(Array.from(w.shop.rows[0]),[0,'Opening balance',135]);
  shop.change(w,'spark','buy');shop.record(w,135,'Sparkle');
  assert.equal(shop.prepare(reload(w),135).balance,85);
  assert.equal(w.dash.gems,135);assert.deepEqual(w.skies,[0,1,2]);assert.equal(w.sky,1);
  assert.throws(()=>shop.change(w,'spark','buy'));
  assert.throws(()=>shop.change(w,'bubble','buy'));
  assert.throws(()=>shop.change(w,'portal','equip'));
  shop.change(w,'spark','remove');shop.change(w,'spark','equip');
  assert.equal(w.shop.rows.length,2);assert.equal(shop.balance(w,135),85);
});
test('Collect all 14 products and equip three effects without repeated charges',()=>{
  const w={};shop.prepare(w,10000);
  for(const p of shop.catalog.filter(p=>p.slot!=='island')) {
    shop.change(w,p.id,'buy');shop.record(w,10000,p.name);
    assert.equal(w.shop.gear[p.slot],p.id);
    assert.equal(w.shop.owned[p.id],p.price);
  }
  const b=shop.prepare(reload(w),10000);
  assert.equal(Object.keys(b.owned).length,14);
  assert.equal(Object.keys(b.gear).length,3);
  assert.equal(b.balance,10000-shop.catalog.filter(p=>p.slot!=='island').reduce((n,p)=>n+p.price,0));
});
test('Run totals coalesce, sky purchases debit, and history rolls forward without losing balance',()=>{
  const w={};shop.prepare(w,0);
  for(let i=1;i<=12;i++) shop.record(w,i,'Dragon Dash',7);
  assert.equal(w.shop.rows.length,1);assert.equal(w.shop.rows[0][2],12);
  shop.record(w,7,'Moonlight sky');assert.equal(w.shop.rows[0][2],-5);
  for(let i=1;i<=200;i++) shop.record(w,7+i,'Island challenge');
  const b=shop.prepare(reload(w),207);
  assert.equal(b.rows.length,150);assert.equal(b.carry,57);assert.equal(b.balance,207);
});
test('An inconsistent balance, unowned effect or corrupt log never silently resets',()=>{
  const w={};shop.prepare(w,135);
  for(const corrupt of [b=>b.balance++,b=>b.gear.land='comic',b=>b.rows[0][2]--]) {
    const broken=reload(w);corrupt(broken.shop);const before=JSON.stringify(broken);
    assert.throws(()=>shop.prepare(broken,135));assert.equal(JSON.stringify(broken),before);
  }
});
test('Decoration unlocks stay separate from Dash equipment and never bill twice',()=>{
  const w={};shop.prepare(w,500);
  shop.change(w,'bubble','buy');shop.record(w,500,'Bubble');
  const gear=reload(w.shop.gear);
  assert.equal(shop.decor.length,10);
  for(const p of shop.decor){
    shop.change(w,p.id,'buy');shop.record(w,500,p.name);
    assert.throws(()=>shop.change(w,p.id,'buy'));
    assert.throws(()=>shop.change(w,p.id,'equip'));
    assert.deepEqual(reload(w.shop.gear),gear);
  }
  const saved=shop.prepare(reload(w),500);
  assert.equal(saved.balance,30);
  assert.equal(saved.rows.length,12);
  const poor={};shop.prepare(poor,4);
  assert.throws(()=>shop.change(poor,'A','buy'));
  assert.equal(poor.shop.balance,4);
});
test('Wishes survive reload, never spend gems and are removed on purchase',()=>{
  let w={};
  shop.prepare(w,100);shop.change(w,'spark','save');
  w=reload(w);shop.prepare(w,100);
  assert.deepEqual(w.shop.wishes,['spark']);assert.equal(w.shop.balance,100);
  shop.change(w,'spark','forget');assert.equal(w.shop.wishes.length,0);
  shop.change(w,'spark','save');shop.change(w,'spark','buy');shop.record(w,100,'Sparkle');
  assert.equal(w.shop.wishes.length,0);assert.equal(w.shop.balance,50);
});
