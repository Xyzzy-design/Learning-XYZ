'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=id=>fs.readFileSync(id+'.js','utf8');
const math='mathPlayground.v1', pet='learningPlayground.pet.v1', humor='learningPlayground.humor.v1';
const encode=JSON.stringify;
function storage() {
  const data=new Map();
  return {get length(){return data.size;},key:i=>[...data.keys()][i],
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
test('Voice order, quality, missing voices and offline filters',()=>{
  const voices=vm.runInNewContext(source('js/features/humor-library')+source('js/features/humor')
    .replace('return {open,goals,encourage,','return {englishVoices,open,goals,encourage,')+';Humor.englishVoices',
    {navigator:{onLine:false}});
  const names=['Zoe','Tom','Alex','Ava','Samantha','Ava (Enhanced)','Allison (Compact)'];
  const input=names.map(name=>({name,lang:'en-US',localService:true}));
  input.push({name:'Allison',lang:'en-US',localService:false});
  assert.deepEqual(Array.from(voices(input,'en-US'),v=>v.name),['Samantha','Ava (Enhanced)','Tom','Zoe','Alex']);
  const mac=['Bells','Karen','Daniel','Samantha','Moira','Samantha','Boing'].map(name=>({name,lang:'en_US',localService:true}));
  assert.deepEqual(Array.from(voices(mac,'en-US'),v=>v.name),['Samantha','Daniel','Karen','Moira']);
  assert.equal(voices(mac.slice(3,4),'en-US').length,1);
  assert.equal(voices([],'en-US').length,0);
});
const legacy=growth=>({version:1,species:'owl',name:'Pip',growth,spent:growth*5+5,
  inventory:{outfits:['scarf'],decor:[]},equipped:{outfit:'scarf',decor:null}});
test('All legacy levels retain stage, spending, inventory and happiness',()=>{
  const AppStore=storage();
  const Pet=vm.runInNewContext(source('js/features/pet')+';Pet',{AppStore});
  Pet.init({getEarnings:()=>5000});
  for(const [old,current] of [[0,0],[2,5],[8,30],[24,100],[60,240]]) {
    const saved=legacy(old);
    if(old===60) { saved.hearts=4;saved.spent+=20; }
    AppStore.setItem(pet,encode(saved));Pet.refresh();
    assert.equal(Pet.state.growth,current);
    assert.equal(Pet.availableStars,5000-saved.spent);
    assert.equal(Pet.state.equipped.outfit,'scarf');
    assert.equal(Pet.state.hearts,saved.hearts);
    assert.equal(AppStore.getItem(pet),encode(saved));
    AppStore.setItem(pet,encode(Pet.state));Pet.refresh();assert.equal(Pet.state.growth,current);
  }
  AppStore.setItem(pet,encode(legacy(61)));Pet.refresh();assert.equal(Pet.readable,false);
});
test('Treasure hunt pays once and only lists available activities',()=>{
  const AppStore=storage(), totals=[0,0,0,0,0];
  const r=vm.runInNewContext(source('js/features/rewards')+';Rewards',{AppStore,practiceTotals:()=>totals,
    Pet:{state:legacy(0),readable:true},CodingSubject:{challenges:()=>[]},PuzzleJig:{challenges:()=>[]},S:{level:2},
    toast(){},SND:{badge(){}},mathChallenges:()=>[],console,$:()=>({})});
  r.init();totals[0]=2;r.sync();assert.equal(r.adventure.won,false);
  totals[3]=2;r.sync();r.sync();
  assert.equal(r.adventure.won,true);
  assert.equal(r.bonus,5);
  assert.deepEqual(Array.from(r.adventure.steps,s=>s.label),['Math','Computer Science','Number Jig']);
});
function device(server) {
  const AppStore=storage();
  const snap=()=>({exists:()=>!!server.record,data:()=>server.record});
  const mock={getDocFromServer:async()=>snap(),runTransaction:async(db,fn)=>{
    await fn({get:async()=>snap(),set:(ref,value)=>{server.record=value;}});
  }};
  const context={AppStore,Blob,mock,location:{reload(){}},navigator:{onLine:true},firebaseConfig:{projectId:'isolated'},
    document:{querySelector:s=>s.startsWith('#subject')},setTimeout:()=>0,clearTimeout(){}};
  const api=vm.runInNewContext(source('js/core/backup')+source('js/core/cloud').replace('return {start,panel,resume:queue};',
    "user={uid:'parent',email:'parent@example.com'};ref={};api=mock;return {panel,merge,sync,captureDefaults,get choice(){return choice;},get message(){return message;}};")+';Cloud',context);
  return {api,context,put:(key,x)=>AppStore.setItem(key,encode(x)),read:key=>JSON.parse(AppStore.getItem(key))};
}
test('Two simulated devices bootstrap, keep voice settings private and merge offline earnings once',async()=>{
  const server={}, a=device(server), b=device(server);
  const progress=(n,sound)=>({stars:n,petEarned:n,sound});
  a.put(math,progress(10,true));a.put(humor,{heard:[1],speaker:'Samantha',voice:true});
  await a.api.sync();assert.equal(a.api.choice,null);assert.equal(server.record.revision,1);
  assert.doesNotMatch(server.record.payload,/speaker|voice|sound/);
  b.put(math,progress(0,false));b.put(humor,{speaker:'Zoe',voice:false});
  b.api.captureDefaults();
  b.context.document.querySelector=()=>true;
  await b.api.sync();assert.equal(b.api.choice,null);assert.equal(b.read(math).stars,0);
  b.context.document.querySelector=s=>s.startsWith('#subject');
  await b.api.sync();
  assert.deepEqual(b.read(math),progress(10,false));assert.equal(b.read(humor).speaker,'Zoe');
  assert.equal(b.read('ollie.recovery.v1').data[math],encode(progress(0,false)));
  b.context.navigator.onLine=false;b.put(math,progress(40,false));await b.api.sync();
  a.put(math,progress(60,true));await a.api.sync();
  b.context.navigator.onLine=true;await b.api.sync();await b.api.sync();await a.api.sync();
  assert.equal(a.read(math).stars,90);assert.equal(b.read(math).stars,90);
  assert.equal(server.record.revision,3);
  await a.api.sync();assert.equal(server.record.revision,3);
});
test('Conflicting pet spending and edits made after a prompt do not silently replace either copy',async()=>{
  const server={},a=device(server),b=device(server);
  a.put(pet,legacy(0));await a.api.sync('upload');
  b.put(pet,legacy(1));await b.api.sync();const first=b.api.choice;
  a.put(pet,legacy(2));await a.api.sync();
  await b.api.sync('upload',first);assert.ok(b.api.choice);assert.equal(server.record.revision,2);
  await b.api.sync('download',b.api.choice);
  a.put(pet,legacy(4));await a.api.sync();b.put(pet,legacy(3));await b.api.sync();
  assert.ok(b.api.choice);assert.equal(b.read(pet).growth,3);assert.equal(a.read(pet).growth,4);
});

test('Signed-in cloud settings only offer sign out when synced, even with a recovery copy',async()=>{
  const a=device({});
  a.put(math,{stars:3});
  a.put('ollie.recovery.v1',{});
  await a.api.sync();
  a.context.el=(tag,attrs,...children)=>({tag,children,
    replaceChildren(...items){this.children=items;},
    append(...items){this.children.push(...items);}
  });
  const {children}=a.api.panel();
  assert.deepEqual(children.filter(x=>x.tag==='button').map(x=>x.children[0]),['Sign out']);
  assert.ok(children.some(x=>x.children.includes('All progress synced')));
  assert.ok(children.some(x=>x.children.includes('parent@example.com')));
});
test('Playing before first download protects independent progress',async()=>{
  const server={},a=device(server),b=device(server);
  a.put(math,{stars:8});await a.api.sync();
  b.put(math,{stars:0});b.api.captureDefaults();
  b.put(math,{stars:2});await b.api.sync();
  assert.ok(b.api.choice);
  assert.equal(b.read(math).stars,2);
  assert.equal(server.record.revision,1);
});
