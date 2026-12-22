'use strict';
// Choose the storage target once, before any subject loads. A running page
// never switches targets, even while async pet or game callbacks finish.
const AppStore = (() => {
  const key='ollie.dev.session.v1';
  let raw=null,closed=false;
  try {raw=sessionStorage.getItem(key);} catch { /* Normal private browsing. */ }
  const sandbox=raw!==null;
  const records=()=>{
    const result=JSON.parse(raw);
    if(!result || typeof result!=='object' || Array.isArray(result)) throw Error('Invalid test session');
    return result;
  };
  function commit(data) {
    if(closed) throw Error('Session closed');
    const text=JSON.stringify(data);
    sessionStorage.setItem(key,text);
    raw=text;
  }
  return Object.freeze({
    sandbox,
    get length(){return sandbox?Object.keys(records()).length:localStorage.length;},
    key(i){return sandbox?Object.keys(records())[i]??null:localStorage.key(i);},
    getItem(k){return sandbox?records()[k]??null:localStorage.getItem(k);},
    setItem(k,v){
      if(!sandbox) {
        localStorage.setItem(k,v);
        if(typeof window!=='undefined' && window.dispatchEvent && /^(learning|math)Playground\./.test(k))
          window.dispatchEvent(new Event('progresssaved'));
        return;
      }
      const data=records();data[k]=String(v);commit(data);
    },
    removeItem(k){
      if(!sandbox) {
        localStorage.removeItem(k);
        if(typeof window!=='undefined' && window.dispatchEvent && /^(learning|math)Playground\./.test(k))
          window.dispatchEvent(new Event('progresssaved'));
        return;
      }
      const data=records();delete data[k];commit(data);
    },
    restart(data) {
      if(data) sessionStorage.setItem(key,JSON.stringify(data));
      else sessionStorage.removeItem(key);
      closed=true;
      history.replaceState(null,'','#subjects');
      location.reload();
    }
  });
})();

const Developer = (() => {
  // Outside both progress prefixes. Normal progress files never include
  // the PIN verifier, snapshots, or a second copy of the learner's data.
  const pinKey='ollie.dev.pin.v1', backupKey='ollie.dev.backup.v1', snapshotKey='ollie.dev.snapshot.v1';
  let taps=[],dialog;
  const btn=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:fn},text);
  function windowFor(title) {
    dialog=el('dialog',{class:'dev-panel','aria-labelledby':'dev-title'},
      el('div',{class:'dev-top'},el('h2',{id:'dev-title'},title),btn('Close',()=>dialog.close())));
    dialog.addEventListener('close',event=>event.target.remove(),{once:true});
    document.body.append(dialog);
    return dialog;
  }
  async function digest(pin,salt) {
    const encoder=new TextEncoder();
    const material=await crypto.subtle.importKey('raw',encoder.encode(pin),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:new Uint8Array(salt)},material,256);
    return Array.from(new Uint8Array(bits)).join('.');
  }
  function access() {
    if(dialog?.open) return;
    if(AppStore.sandbox) return tools();
    const panel=windowFor('Developer Mode');
    let saved;
    try {
      saved=JSON.parse(localStorage.getItem(pinKey));
      if(!crypto.subtle) throw Error();
    } catch {
      panel.append(el('p',{},'Developer Mode requires secure browser storage and HTTPS or localhost.'));
      panel.showModal();return;
    }
    const field=label=>el('input',{type:'password',inputmode:'numeric',maxlength:8,minlength:6,
      required:true,pattern:'[0-9]{6,8}',autocomplete:'off','aria-label':label,placeholder:label});
    const pin=field(saved?'Developer PIN':'New PIN'),again=field('Repeat PIN');
    const status=el('p',{role:'status'});
    const submit=el('button',{class:'dev-main',type:'submit'},saved?'Enter sandbox':'Set PIN and enter');
    async function enter(e) {
      e.preventDefault();
      if(submit.disabled) return;
      if(!saved && pin.value!==again.value) {status.textContent='The PINs do not match.';return;}
      submit.disabled=true;
      try {
        const salt=saved?.salt || Array.from(crypto.getRandomValues(new Uint8Array(16)));
        const hash=await digest(pin.value,salt);
        if(!panel.open) return;
        if(saved && saved.hash!==hash) {
          pin.value='';pin.focus();status.textContent='Incorrect PIN.';return;
        }
        if(localStorage.getItem(pinKey)!==(saved?JSON.stringify(saved):null)) {
          status.textContent='The PIN changed. Reopen Developer Mode.';return;
        }
        const text=Backup.buildFile(AppStore);
        const {data}=Backup.parseFile(text);
        localStorage.setItem(backupKey,text);
        if(localStorage.getItem(backupKey)!==text) throw Error();
        if(!saved) localStorage.setItem(pinKey,JSON.stringify({salt,hash}));
        AppStore.restart(data);
      } catch {status.textContent='Could not start safely. Check browser storage and available space.';}
      finally {submit.disabled=false;}
    }
    panel.append(el('p',{},saved?'Enter your PIN to test a copy of current progress.':'Choose a 6–8 digit PIN for this browser. This is a local guard against accidental access.'),
      el('p',{},'Entering saves a recovery copy and reloads this tab. Finish any open round first.'),
      el('form',{onsubmit:enter},pin,saved?null:again,submit,status));
    panel.showModal();pin.focus();
  }
  function exit() {
    Arcade.leave();
    AppStore.restart(null);
  }
  function tools() {
    if(!AppStore.sandbox || dialog?.open) return;
    Arcade.pause();
    const panel=windowFor('Developer Mode');
    const status=el('p',{class:'dev-status',role:'status'});
    const wallet=el('strong');
    const info=el('p');
    const controls=el('div',{class:'dev-grid'});
    panel.append(el('p',{},'Sandbox only · Changes stay in this tab. Save a snapshot before exiting to keep your tests.'),wallet,status,controls);
    function group(title,...children) {
      controls.append(el('section',{},el('h3',{},title),...children));
    }
    const select=(label,items)=>el('select',{'aria-label':label},...items.map(([value,name])=>el('option',{value},name)));
    function refresh() {
      wallet.textContent=(Pet.availableStars??'Unavailable')+' ⭐ available';
      const world=Arcade.testing();
      info.textContent='Pet Island · '+(Rewards.arcade.owned?'Unlocked':'Locked')+' · '+(world.time?'Unlimited':world.left+' left')+' · '+world.gems+' 💎';
      dashBtn.textContent=Rewards.arcade.dash?'Lock Dragon Dash':'Unlock Dragon Dash';
      accessBtn.textContent=Rewards.arcade.owned?'Lock Pet Island':'Unlock Pet Island';
      timer.textContent=world.time?'Use daily limit':'Unlimited time';
      modes.textContent=world.modes?'Use earned modes':'All modes & worlds';
      materials.textContent=world.all?'Use level materials':'All materials';
      restore.disabled=!localStorage.getItem(snapshotKey);
    }
    function action(label,fn,message) {
      return btn(label,()=>{
        try {
          fn();updateHeader();refresh();
          status.textContent=message || 'Updated in sandbox.';
        } catch(e) {status.textContent=e.message||'Could not save test changes.';}
      });
    }
    function visit(path) {
      panel.close();navigate(path);
    }
    group('Test stars',...[100,500,1000].map(n=>action('+'+n+' ⭐',()=>Rewards.testChange('stars',n))),
      btn('History',()=>{panel.close();Rewards.open();}));
    const skill=select('Skill',Object.entries(Coach.names));
    const level=select('Practice level',[1,2,3,4].map(n=>[n,'Level '+n]));
    const blocks=select('Completed easy rounds',[0,1,2,3,4].map(n=>[n,'Round '+(n+1)]));
    const calculation=el('p',{role:'status'});
    function inspect() {
      const p=SmartStars.plan(skill.value,+level.value);
      calculation.textContent=SmartStars.inspect(p.id,p.level);
      return p;
    }
    skill.onchange=level.onchange=inspect;
    inspect();
    group('Smart stars',skill,level,blocks,calculation,
      action('Set mastery & repeat count',()=>{SmartStars.test(skill.value,+level.value,+blocks.value);inspect();}),
      action('Award mastery',()=>{Coach.testMastery(skill.value,+level.value,true);inspect();}),
      action('Perfect round',()=>{
        const p=inspect(), n=Object.hasOwn(CodingSubject.activities,p.id)?6:10;
        Coach.complete(Array(n).fill(p),n);
        if(n===6) CodingSubject.earn(p,n,n);
        else {SmartStars.credit(p,n);save();}
        inspect();
      }),
      action('Five recoveries',()=>Coach.testReview()),
      action('Mixed win',()=>Coach.complete(Object.keys(Coach.names).slice(0,6).map(id=>SmartStars.plan(id,4)),6,true)),
      btn('Celebrate',()=>{
        panel.close();confetti();SND.badge();
        const celebration=el('div',{class:'toast'},Humor.encourage('Wow! You mastered a new level!'));
        document.body.append(celebration);
        setTimeout(()=>celebration.remove(),3000);
      }),
      btn('Reset sandbox',()=>{
        if(confirm('Start a blank sandbox? This clears all test progress in this tab, including stars and mastery. Your normal progress and saved snapshot stay safe.')) AppStore.restart({});
      }));
    const species=select('Pet species',[['owl','Owl'],['cat','Cat'],['dragon','Dragon']]);
    const stages=select('Growth stage',[[0,'1 · Baby'],[1,'2 · Little'],[2,'3 · Young'],[3,'4 · Adult'],[4,'5 · Star'],[5,'6 · Legendary']]);
    species.value=Pet.state?.species||'owl';
    stages.value=String([0,5,30,100,240,500].filter(n=>n<=(Pet.state?.growth||0)).length-1);
    group('Test pet',species,stages,action('Apply pet',()=>Pet.testPet(species.value,Number(stages.value))),
      btn('Visit pet',()=>visit('pet')));
    const dashBtn=action('',()=>Rewards.testChange(Rewards.arcade.dash?'lockDash':'unlockDash'));
    const accessBtn=action('',()=>Rewards.testChange(Rewards.arcade.owned?'lock':'unlock'));
    const timer=action('',()=>Arcade.testing('unlimited'));
    const modes=action('',()=>Arcade.testing('modes'));
    const materials=action('',()=>Arcade.testing('materials'));
    group('Arcade',info,accessBtn,dashBtn,timer,action('Reset timer',()=>{
      Rewards.testChange('reset');
      if(Arcade.testing().time) Arcade.testing('unlimited');
      Arcade.testing('reset');
    }),action('Use up time',()=>Arcade.testing('expire')),action('+10 gems',()=>Arcade.testing('gems')),materials,
    modes,btn('Visit arcade',()=>visit('arcade')));
    group('Test gems',...[100,500,1000].map(n=>action('+'+n+' 💎',()=>Arcade.testing('gems',n))),
      btn('Gem Shop',()=>visit('arcade/shop')));
    const sound=select('Sound effect',Object.keys(SND).filter(k=>k!=='mute').map(k=>[k,k[0].toUpperCase()+k.slice(1)]));
    group('Sound studio',sound,btn('Play sound',()=>{
      if(!S.sound) {status.textContent='Unmute the sandbox to hear previews.';return;}
      SND.mute();SND[sound.value](1);
    }),btn('Voice preview',()=>{
      panel.close();Humor.open();
      const settings=$('.comic-settings');
      if(settings && !settings.hidden) settings.open=true;
    }),btn('Toggle sound',()=>{toggleSound();status.textContent=S.sound?'Sound on':'Sound off';}));
    const badges=el('div',{class:'dev-badges'});
    function preview(earned) {
      const list=[...BADGES.map(b=>challenge(b.name,b.icon,b.desc,0,1)),...mathChallenges(),...CodingSubject.challenges(),
        ...PuzzleJig.challenges(),...Coach.badges(),...Humor.goals(),...Arcade.badges(),...Arcade.dashBadges()];
      badges.replaceChildren(advancedPanel(earned?'Earned preview':'Locked preview',list.map(g=>({...g,count:earned?g.goal:0,detail:''}))));
    }
    group('Badge preview',btn('Earned',()=>preview(true)),btn('Locked',()=>preview(false)),btn('Clear preview',()=>badges.replaceChildren()),badges);
    const restore=btn('Restore snapshot',()=>{
      try {
        const snapshot=JSON.parse(localStorage.getItem(snapshotKey));
        if(snapshot.type!=='ollie-test') throw Error();
        const {data}=Backup.parseFile(snapshot.file);
        if(confirm('Replace this sandbox with your saved test snapshot?')) AppStore.restart(data);
      } catch {status.textContent='Snapshot unavailable.';}
    });
    group('Snapshots',action('Save snapshot',()=>{
      if(localStorage.getItem(snapshotKey) && !confirm('Replace the previous test snapshot?')) throw Error('Snapshot unchanged.');
      localStorage.setItem(snapshotKey,JSON.stringify({type:'ollie-test',file:Backup.buildFile(AppStore)}));
    },'Test snapshot saved on this browser.'),restore,btn('Download recovery backup',()=>{
      const file=localStorage.getItem(backupKey);
      if(file) Backup.download(file,'ollies-before-testing.json');
    }));
    panel.append(btn('Exit to normal mode',exit,'dev-main'));
    panel.addEventListener('close',()=>{
      // Refresh only pages that can be redrawn without interrupting practice.
      if(['','subjects','pet','pet/shop','arcade','arcade/shop','math/trophies'].includes(location.hash.slice(1)) && !$('.humor[open]') && !$('dialog[open]')) route();
    },{once:true});
    try {refresh();} catch {status.textContent='Test storage unavailable. Exit and start a fresh copy.';}
    panel.showModal();
  }
  function init() {
    window.addEventListener('hashchange',()=>{taps=[];});
    if(!AppStore.sandbox) return;
    const bar=el('div',{class:'dev-bar'},btn('Developer Mode · Tools',tools),btn('Exit sandbox',exit));
    $('header').append(bar);
  }
  function tap() {
    if(!$('#subjectPicker.active')) {taps=[];return false;}
    const now=performance.now();
    taps=taps.filter(t=>now-t<4500);taps.push(now);
    if(taps.length<7) return false;
    taps=[];access();return true;
  }
  return {init,tap};
})();
