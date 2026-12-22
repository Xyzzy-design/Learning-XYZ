'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const store=new Map();
const AppStore={get length(){return store.size;},key:i=>[...store.keys()][i],getItem:k=>store.get(k)};
const studio=vm.runInNewContext(fs.readFileSync('js/features/studio.js','utf8')+'\nStudio',{AppStore});

test('Repeat paints independent frames and advances the cursor and color',()=>{
  const {frames,error}=studio.run(['repeat6','paint','right','down','next','end']);
  assert.equal(error,undefined);
  assert.equal(frames.length,24);
  assert.equal(frames[0].pixels.filter(Boolean).length,1);
  assert.equal(frames.at(-1).cursor,54);
  for(let n=0;n<6;n++)assert.equal(frames.at(-1).pixels[n*9],n+1);
});
test('programs report errors without executing unknown instructions or leaving the canvas',()=>{
  for(const program of [[],['end'],['repeat2','end'],['repeat2','paint'],['repeat2','repeat3','right','end','end'],['up'],['left'],['repeat8','right','end'],['repeat8','down','end'],['repeat99'],['alert(1)'],Array(49).fill('paint')]){
    assert.ok(studio.run(program).error,program.join(' '));
  }
  assert.equal(studio.run(['repeat8','right','end']).frames.length,7);
});
test('only valid creative projects are listed and storage is never rewritten by browsing',()=>{
  const base='learningPlayground.project.v1.';
  const pixel={name:'Smile',type:'pixel',data:Array(64).fill(2),at:1};
  const code={name:'Steps',type:'code',data:['paint','down'],at:2};
  store.set(base+'a',JSON.stringify(pixel));
  store.set(base+'b',JSON.stringify(code));
  store.set(base+'c','{');
  store.set(base+'d',JSON.stringify({...pixel,data:Array(64).fill(-1)}));
  store.set(base+'e',JSON.stringify({...code,data:['paint',null]}));
  store.set('learningPlayground.island.v1',JSON.stringify(pixel));
  const before=[...store];
  assert.equal(studio.projects().map(p=>p.name).join(','),'Steps,Smile');
  assert.deepEqual([...store],before);
});
