'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

const source=name=>fs.readFileSync(name,'utf8');
const sessionKey='ollie.dev.session.v1';
function storage(data={}) {
  return {
    get length(){return Object.keys(data).length;},
    key:i=>Object.keys(data)[i]??null,
    getItem:k=>data[k]??null,
    setItem(k,v){data[k]=String(v);},
    removeItem(k){delete data[k];}
  };
}
function boot(localStorage,sessionStorage) {
  const ctx=vm.createContext({localStorage,sessionStorage,history:{replaceState(){}},location:{reload(){}}});
  for(const file of ['js/core/developer.js','js/core/backup.js']) vm.runInContext(source(file),ctx,{filename:file});
  return vm.runInContext('({AppStore,Backup})',ctx);
}
test('All scripts that save progress use the storage selected before boot',()=>{
  const scripts=[...source('index.html').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
  assert.equal(scripts.shift(),'js/core/developer.js');
  for(const name of scripts) assert.doesNotMatch(source(name),/\b(localStorage|sessionStorage)\b/,name);
});
test('Normal backups exclude PIN, automatic recovery data, and developer snapshots',()=>{
  const local=storage({'mathPlayground.v1':'{}','ollie.dev.pin.v1':'secret',
    'ollie.dev.backup.v1':'private','ollie.dev.snapshot.v1':'test','example.other':'ignored'});
  const {AppStore,Backup}=boot(local,storage());
  assert.equal(AppStore.sandbox,false);
  assert.deepEqual(JSON.parse(Backup.buildFile(AppStore)).data,{'mathPlayground.v1':'{}'});
});
test('Sandbox data persists on reload, stays isolated from normal tabs and never overwrites newer progress on exit',()=>{
  const normal={'mathPlayground.v1':'{"stars":10}','learningPlayground.money.v1':'{}'};
  const local=storage(normal),session=storage();
  const {AppStore,Backup}=boot(local,session);
  AppStore.restart(Backup.collect(AppStore));
  const sandbox=boot(local,session).AppStore;
  assert.equal(sandbox.sandbox,true);
  sandbox.setItem('mathPlayground.v1','{"stars":1010}');
  sandbox.removeItem('learningPlayground.money.v1');
  assert.equal(normal['mathPlayground.v1'],'{"stars":10}');
  assert.equal(normal['learningPlayground.money.v1'],'{}');
  const other=boot(local,storage()).AppStore;
  other.setItem('mathPlayground.v1','{"stars":25}');
  const resumed=boot(local,session).AppStore;
  assert.equal(resumed.getItem('mathPlayground.v1'),'{"stars":1010}');
  assert.equal(resumed.getItem('learningPlayground.money.v1'),null);
  resumed.restart(null);
  assert.throws(()=>resumed.setItem('mathPlayground.v1','{}'));
  assert.equal(session.getItem(sessionKey),null);
  assert.equal(boot(local,session).AppStore.getItem('mathPlayground.v1'),'{"stars":25}');
});
test('Failed sandbox writes cannot fall back to the normal wallet',()=>{
  const wallet='learningPlayground.rewards.v1';
  const local=storage({[wallet]:'normal'}),session=storage({[sessionKey]:'{}'});
  const {AppStore}=boot(local,session);
  session.setItem=()=>{throw Error('Quota');};
  assert.throws(()=>AppStore.setItem(wallet,'test'));
  assert.equal(local.getItem(wallet),'normal');
  assert.equal(AppStore.getItem(wallet),null);
});
