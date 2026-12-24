'use strict';
// The live game always uses AppStore. A confirmed server copy is the common
// ancestor for offline edits. Device settings never enter the cloud payload.
const Cloud = (() => {
  const math='mathPlayground.v1', prefix='learningPlayground.';
  const humor=prefix+'humor.v1', rewards=prefix+'rewards.v1';
  const privateFields={[math]:['sound'],[humor]:['speaker','style','voice']};
  const meta='ollie.sync.v1', recovery='ollie.recovery.v1';
  const intent='ollie.sync.inflight.v1';
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function portable(data) {
    const out={};
    for(const key of Object.keys(data).sort()) {
      const item=JSON.parse(data[key]);
      for(const field of privateFields[key]||[]) delete item[field];
      if(key!==humor || Object.keys(item).length) out[key]=JSON.stringify(item);
    }
    return out;
  }
  const snapshot=()=>portable(Backup.collect(AppStore));
  // app.js writes default records even before the learner starts playing.
  const initial='ollie.sync.initial.v1';
  let fresh=false;
  try { fresh=!AppStore.sandbox && !Object.keys(snapshot()).length; } catch {}
  function captureDefaults() {
    if(fresh) {
      fresh=false;
      AppStore.setItem(initial,JSON.stringify(snapshot()));
    }
  }
  function personalize(remote,local) {
    const out={...remote};
    for(const [key,fields] of Object.entries(privateFields)) {
      if(!local[key]) continue;
      const item=JSON.parse(out[key]||'{}'), prefs=JSON.parse(local[key]);
      for(const field of fields) if(Object.hasOwn(prefs,field)) item[field]=prefs[field];
      if(Object.keys(item).length) out[key]=JSON.stringify(item);
    }
    return out;
  }
  function mergeCoach(b,l,r) {
    const prev=JSON.parse(b||'{}'), a=JSON.parse(l), z=JSON.parse(r);
    const result={...z,solo:a.solo+z.solo-(prev.solo||0)};
    for(const field of ['partial','skills','wins']) {
      const combined={...z[field]};
      for(const [id,value] of Object.entries(a[field]||{})) {
        const start=prev[field]?.[id], other=z[field]?.[id];
        if(same(value,start)) continue;
        if(same(other,start)||same(other,value)) combined[id]=value;
        else if(field==='skills') {
          const newest=value.at>other.at?value:other;
          combined[id]={...newest,mastered:{...value.mastered,...other.mastered},
            levels:{...value.levels,...other.levels,...newest.levels}};
        } else if(field==='partial') combined[id]=[...new Set([...value,...other])].slice(-40);
        else throw Error('Different achievements');
      }
      result[field]=combined;
    }
    const union=(a,b)=>[...new Set([...a,...b])];
    result.recoveries=union(a.recoveries,z.recoveries).slice(0,25);
    if(a.day===z.day) result.finished=union(a.finished,z.finished);
    if(same(z.queue,prev.queue)) result.queue=a.queue;
    else if(!same(a.queue,prev.queue)) result.queue=union(z.queue.map(q=>JSON.stringify(q)),
      a.queue.map(q=>JSON.stringify(q))).slice(-60).map(q=>JSON.parse(q));
    return JSON.stringify(result);
  }
  function merge(base,device,server) {
    const out={};
    // Wallet totals are derived from the subjects and pet. Keep the server
    // journal and let Rewards.sync post missing earnings after reload.
    const journal=x=>JSON.parse(x[rewards]||'{}');
    const old=journal(base), here=journal(device), there=journal(server);
    const paid=x=>x.spent!==old.spent || !same(x.arcade,old.arcade);
    if(paid(here)&&paid(there)) throw Error('Concurrent purchases');
    for(const key of new Set([...Object.keys(base),...Object.keys(device),...Object.keys(server)])) {
      const b=base[key], l=device[key], r=server[key];
      let value;
      if(l===b) value=r;
      else if(r===b) value=l;
      else if(key===rewards) {
        const primary=paid(here)?here:there, other=primary===here?there:here;
        if(other.awards?.some(id=>id.startsWith('trail/')&&!old.awards?.includes(id)&&!primary.awards.includes(id)))
          throw Error('Different bonus awards');
        value=JSON.stringify({...primary,wishes:same(here.wishes,old.wishes)?there.wishes:here.wishes});
      } else if(key===prefix+'coach.v1') {
        value=mergeCoach(b,l,r);
      } else if(key===math || /^learningPlayground\.(english|coding|science)\.v1$/.test(key)) {
        if(!l||!r) throw Error('Subject removed');
        const prev=JSON.parse(b||'{}'), a=JSON.parse(l), z=JSON.parse(r);
        const combined={...z};
        for(const field of Object.keys(a)) {
          if(same(a[field],prev[field])) continue;
          if(['stars','petEarned','perfectRounds','expertRounds','mixedRounds'].includes(field)) {
            const start=prev[field]??0, remote=z[field]??0;
            if(![start,a[field],remote].every(Number.isSafeInteger)||Math.min(a[field],remote)<start)
              throw Error('Reset progress');
            combined[field]=remote+a[field]-start;
          } else if(same(z[field],prev[field])||same(a[field],z[field])) combined[field]=a[field];
          else if(['lastPractice','recentJokes'].includes(field)) continue;
          else if(field==='bestStreak') combined[field]=Math.max(a[field],z[field]);
          else if(['done','best','badges','smartStars'].includes(field)) {
            combined[field]={...z[field]};
            for(const [id,n] of Object.entries(a[field])) {
              const original=prev[field]?.[id], other=z[field]?.[id];
              if(same(n,original)) continue;
              if(same(other,original)) combined[field][id]=n;
              else if(typeof n==='number' && typeof other==='number')
                combined[field][id]=field==='done'?other+n-(original||0):field==='best'&&key===math?Math.min(n,other):Math.max(n,other);
              else if(!same(n,other)) throw Error('Different records');
            }
          } else throw Error('Different subject edits');
        }
        value=JSON.stringify(combined);
      } else if(l===r || key===prefix+'recent.v1') value=r;
      else throw Error('Different edits to '+key);
      if(value!==undefined) out[key]=value;
    }
    return portable(out);
  }

  let auth,db,api,user,ref,unsubscribe,box,busy=false,choice=null,timer;
  let message='Local only', last=0, pending=false;
  const state=()=>JSON.parse(AppStore.getItem(meta)||'null');
  const status=text=>{message=text;render();};
  const linked=()=>firebaseConfig.projectId+'/'+user.uid;
  const file=data=>JSON.stringify({app:'ollies-learning',version:1,savedAt:new Date().toISOString(),data});
  function remember(data,revision) {
    last=Date.now();
    const previous=state();
    if(previous?.account!==linked() || previous.revision!==revision || !same(previous.data,data))
      AppStore.setItem(meta,JSON.stringify({account:linked(),data,revision,last}));
    AppStore.removeItem(intent);
    AppStore.removeItem(initial);
  }
  function apply(data,remote) {
    const before=Backup.buildFile(AppStore);
    AppStore.setItem(recovery,before);
    try {
      Backup.restore(AppStore,personalize(data,JSON.parse(before).data));
      remember(remote.data,remote.revision);
    } catch(error) {
      Backup.restore(AppStore,JSON.parse(before).data);
      throw error;
    }
    choice=null;
    location.reload();
  }
  function decode(doc) {
    if(!doc.exists()) return {revision:0,data:{}};
    const {payload,revision}=doc.data();
    if(!Number.isSafeInteger(revision)||revision<1) throw Error('Invalid revision');
    const data=Backup.parseFile(file(JSON.parse(payload))).data;
    return {revision,data:portable(data)};
  }
  function queue() {
    if(!user) return;
    if(choice) {
      try {choice.local=snapshot();render();} catch {status('Check device storage.');}
      return;
    }
    pending=true;
    if(!busy) status(navigator.onLine?'Changes pending':'Offline · changes stay on this device');
    clearTimeout(timer);
    timer=setTimeout(()=>sync(),1300);
  }
  async function sync(mode='',expected=null) {
    if(!user || (choice&&!mode)) return;
    clearTimeout(timer);
    if(busy) {pending=true;return;}
    if(!navigator.onLine) return status('Offline · changes stay on this device');
    const target=ref;
    busy=true; pending=false;status('Checking…');
    try {
      const remote=decode(await api.getDocFromServer(target));
      if(ref!==target) return;
      const local=snapshot(), saved=state(), base=saved?.account===linked()?saved:null;
      if(expected && (expected.revision!==remote.revision || !same(expected.local,local))) mode='';
      if(base && remote.revision<base.revision) throw Error('Revision rollback');
      if(same(local,remote.data)) {
        remember(local,remote.revision);choice=null;return status('All progress synced');
      }
      // If a tab closed during a write, never replay its earnings against
      // a newer revision until the parent has reviewed both copies.
      const inflight=JSON.parse(AppStore.getItem(intent)||'null');
      const uncertain=inflight?.account===linked() && remote.revision>inflight.revision;
      if(mode==='download' && remote.revision) return apply(remote.data,remote);
      let next;
      if(mode==='upload') next=local;
      else if(!saved && !uncertain && !remote.revision) next=local;
      else if(!saved && !uncertain && (!Object.keys(local).length || JSON.stringify(local)===AppStore.getItem(initial)))
        next=remote.data;
      else if(base && !uncertain && remote.revision>=base.revision) {
        if(same(remote.data,base.data)) next=local;
        else if(same(local,base.data)) next=remote.data;
        else {
          try {next=merge(base.data,local,remote.data);} catch { /* Ask before discarding either copy. */ }
        }
      }
      if(!next) {
        if(!choice && !box?.isConnected && typeof toast==='function')
          toast('Cloud Sync needs a parent’s choice in Settings.');
        choice={...remote,local};
        return status(remote.revision?'Choose which progress to keep':'Confirm your first upload');
      }
      choice=null;
      if(!same(next,local)) {
        if(!mode && (document.hidden || !document.querySelector('#subjectPicker.active') || document.querySelector('dialog[open]'))) {
          return status('Cloud changes ready · close Settings and return home to update');
        }
        return apply(next,remote);
      }
      const payload=JSON.stringify(local);
      if(new Blob([payload]).size>900000) return status('Save too large for sync. Export a backup.');
      AppStore.setItem(intent,JSON.stringify({account:linked(),revision:remote.revision}));
      await api.runTransaction(db,async tx=>{
        const current=decode(await tx.get(target));
        if(ref!==target || current.revision!==remote.revision) throw Error('Changed');
        tx.set(target,{payload,revision:remote.revision+1});
      });
      if(ref!==target) return;
      remember(local,remote.revision+1);
      if(!same(local,snapshot())) queue();
      status(pending?'Changes pending':'All progress synced');
    } catch(error) {
      if(ref!==target) return;
      if(error.message==='Changed') {AppStore.removeItem(intent);queue();}
      if(['unavailable','deadline-exceeded','aborted'].includes(error.code))
        timer=setTimeout(()=>sync(),15000);
      status('Sync paused · '+(error.code||'check connection and storage')+'. Local progress kept.');
    } finally {
      busy=false;
      if(pending && user && !choice) queue();
      else render();
    }
  }
  function render() {
    if(!box) return;
    const btn=(label,fn)=>el('button',{type:'button',onclick:fn},label);
    box.replaceChildren(el('h3',{},'☁ Cloud Sync'),el('p',{role:'status'},message));
    if(!firebaseConfig) box.append(el('small',{},'A parent can connect a Firebase project. Progress stays on this device.'));
    else if(user) {
      box.append(el('small',{},user.email),el('small',{},last?'Last confirmed '+new Date(last).toLocaleString():'No confirmed sync yet'));
      if(choice) {
        const expected={...choice};
        const describe=data=>{
          const pet=JSON.parse(data[prefix+'pet.v1']||'{}');
          const wallet=JSON.parse(data[rewards]||'{}');
          return [JSON.parse(data[math]||'{}').name||'Explorer',pet.name||'No pet',
            (wallet.totals||[]).reduce((a,b)=>a+b,0)+' practice stars'].join(' · ');
        };
        box.append(el('p',{},'Device · '+describe(expected.local)));
        if(expected.revision) box.append(el('p',{},'Cloud · '+describe(expected.data)),
          btn('Save cloud backup',()=>Backup.download(file(expected.data),'cloud-progress.json')),
          btn('Use cloud on this device',()=>{
            if(confirm('Replace device progress and reload? Your current progress will be backed up locally.')) sync('download',expected);
          }));
        box.append(btn(expected.revision?'Replace cloud with device':'Start syncing this device',()=>{
          if(expected.revision) {
            if(!confirm('Replace all cloud progress with this device? A cloud backup will download first.')) return;
            Backup.download(file(expected.data),'previous-cloud.json');
          }
          sync('upload',expected);
        }));
      }
      box.append(btn('Sign out',async()=>{
        if(confirm('Stop syncing? This device will keep its progress, visible to anyone who uses it.')) {
          try {await api.signOut(auth);} catch {status('Sign out failed. Try again.');}
        }
      }));
    } else if(auth) {
      const email=el('input',{type:'email',autocomplete:'username',required:''});
      const password=el('input',{type:'password',autocomplete:'current-password',required:''});
      box.append(el('small',{},'Sign in to sync progress automatically across devices.'),el('form',{onsubmit:async event=>{
        event.preventDefault();
        try {await api.signInWithEmailAndPassword(auth,email.value.trim(),password.value);}
        catch {status('Could not sign in. Check your email, password and connection.');}
      }},el('label',{},'Parent email',email),el('label',{},'Password',password),el('button',{type:'submit'},'Sign in')));
    }

    if(busy) box.querySelectorAll('button').forEach(b=>b.disabled=true);
  }
  function panel() {
    box=el('section',{class:'cloud-panel'});
    try {render();} catch {box.textContent='Cloud Sync needs device storage.';}
    return box;
  }
  async function start() {
    if(AppStore.sandbox || !firebaseConfig || auth) return;
    try {
      captureDefaults();
      const root='https://www.gstatic.com/firebasejs/11.10.0/firebase-';
      const [app,login,store]=await Promise.all(['app','auth','firestore'].map(id=>import(root+id+'.js')));
      api={...login,...store};
      const project=app.initializeApp(firebaseConfig,'learning');
      auth=login.getAuth(project);db=store.getFirestore(project);
      login.onAuthStateChanged(auth,account=>{
        unsubscribe?.();clearTimeout(timer);
        user=account;choice=null;last=0;ref=null;
        if(!user) return status('Local only');
        ref=store.doc(db,'families',user.uid,'profiles','main');
        status('Checking…');
        unsubscribe=store.onSnapshot(ref,snap=>{
          if(!snap.metadata.hasPendingWrites && !snap.metadata.fromCache && !choice) queue();
        },()=>status('Cannot read profile. Check Firebase rules.'));
        sync();
      });
      window.addEventListener('hashchange',queue);
      window.addEventListener('online',queue);
      window.addEventListener('offline',()=>{if(user)status('Offline · progress saved locally');});
      window.addEventListener('storage',event=>{
        if(event.key===recovery && user) location.reload();
      });
      document.addEventListener('visibilitychange',()=>{if(!document.hidden) queue();});
      window.addEventListener('progresssaved',queue);
    } catch {
      status('Cloud unavailable. Reopen online to retry.');
      window.addEventListener('online',start,{once:true});
    }
  }
  return {start,panel,resume:queue};
})();
