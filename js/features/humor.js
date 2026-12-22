'use strict';
const Humor = (() => {
  const {jokes,riddles} = HumorLibrary;
  const categories = [...new Set(jokes.map(j => j.category))];
  const key = 'learningPlayground.humor.v1';
  const styles = {
    owl:['Clever',1.05,.94,1500,'Silly'],
    cat:['Playful',1.12,1,1200,'Animals'],
    dragon:['Mischievous',.99,.93,2200,'Knock-knock'],
    kitten:['Silly',1.19,1.02,1200,'Silly'],
    egg:['Sleepy',.96,.83,1900,'Animals']
  };
  // Use the voice identifier rather than its position. Browsers populate
  // the list asynchronously and may reorder it after a voice download.
  const voiceId = v => v.voiceURI || v.lang+'|'+v.name;
  function englishVoices(list,locale) {
    const picks=['Samantha','Ava','Allison','Tom','Zoe'];
    const novelty=/\b(whisper|novelty|espeak|zarvox|trinoids|bad news|good news|hysterical|boing|bells|bubbles|cellos|deranged|wobble|bahh|organ|superstar|albert|jester|robot)\b/i;
    const score=v=>Number(/premium/i.test(v.name))*8+Number(/enhanced|natural|neural/i.test(v.name))*4+
      Number(v.localService)*2+Number(v.lang===locale);
    const available=list.filter(v=>/^en(?:$|[-_])/i.test(v.lang) && !novelty.test(v.name) && !/compact/i.test(v.name)
      && (v.localService || navigator.onLine!==false)).sort((a,b)=>score(b)-score(a));
    // Prefer familiar voices, then fill gaps from this browser's English voices.
    const seen=new Set();
    const result=[];
    function add(v) {
      if(!v || seen.has(voiceId(v))) return;
      const label=v.lang+'|'+v.name.replace(/\b(enhanced|premium|natural|neural)\b/ig,'').replace(/[^a-z0-9]/ig,'').toLowerCase();
      if(result.some(entry=>entry.label===label)) return;
      seen.add(voiceId(v));
      result.push({label,v});
    }
    for(const name of picks) add(available.find(v=>new RegExp('\\b'+name+'\\b','i').test(v.name)));
    for(const v of available.filter(v=>/enhanced|natural|neural|premium/i.test(v.name))) add(v);
    for(const name of ['Daniel','Karen','Moira','Tessa','Rishi'])
      add(available.find(v=>new RegExp('\\b'+name+'\\b','i').test(v.name)));
    available.forEach(add);
    return result.map(entry=>entry.v);
  }
  function delivery(pitch,rate,style,mood) {
    const [tone,pace] = {Bright:[.055,1],Gentle:[0,.91],Lively:[.09,1.055]}[style];
    const [lift,speed] = {ask:[.025,.98],answer:[.055,1.035],think:[-.04,.91],
      cheer:[.075,1.04],story:[0,1]}[mood];
    return {pitch:Math.min(1.06,1+(pitch-1+tone+lift)*.25),rate:Math.max(.78,rate*pace*speed)};
  }
  const ids = new Set(jokes.map(j=>j.id));
  const puzzles = new Set(riddles.map(r=>r.id));
  function read() {
    let data;
    try { data = JSON.parse(AppStore.getItem(key)); } catch { /* Play without storage. */ }
    const list = (name, valid=ids) => new Set(Array.isArray(data?.[name]) ? data[name].filter(id=>valid.has(id)) : []);
    return {
      heard:list('heard'), cycle:list('cycle'), favorites:list('favorites'),
      saved:list('saved'), liked:list('liked'), disliked:list('disliked'),
      played:list('played',puzzles), solved:list('solved',puzzles),
      speaker:typeof data?.speaker==='string'?data.speaker:'',
      style:['Bright','Gentle','Lively'].includes(data?.style)?data.style:'Bright',
      voice:data?.voice!==false, last:ids.has(data?.last)?data.last:null
    };
  }
  function goals(d=read()) {
    const explored = new Set(jokes.filter(j=>d.heard.has(j.id)).map(j=>j.category));
    return [
      challenge('First Giggle','😄','Enjoy 5 different jokes',d.heard.size,5),
      challenge('Giggle Collector','😂','Enjoy 50 different jokes',d.heard.size,50),
      challenge('Comedy Fan','❤️','Save 15 different jokes',d.saved.size,15),
      challenge('Riddle Detective','🔎','Solve 25 different riddles',d.solved.size,25),
      challenge('Comedy Explorer','🎭','Try every joke category',explored.size,categories.length),
      challenge('Comedy Legend','👑','Enjoy the entire joke collection',d.heard.size,jokes.length)
    ];
  }
  function draw(pool,d,preferred,topic) {
    const scores = {};
    for (const j of jokes) {
      const delta = Number(d.liked.has(j.id)) + Number(d.favorites.has(j.id)) - Number(d.disliked.has(j.id));
      scores[j.category]=(scores[j.category]||0)+delta;
    }
    const weights = pool.map(j=> Math.max(.3,1+Math.tanh(scores[j.category]/3)*.7)
      * (j.category===preferred?1.6:1) * (j.category===topic?3:1) * (d.disliked.has(j.id) ? .2 : 1));
    let n = Math.random()*weights.reduce((a,b)=>a+b,0);
    return pool.find((_,i)=>(n-=weights[i])<0) || pool[0];
  }
  function open(options) {
    const d = read();
    const portrait = Pet.portrait('comic-pet') || el('img',{src:'assets/images/pets/pet-owl.svg',alt:'',class:'comic-pet'});
    const kind = portrait.getAttribute('src').slice(4,-4).split('-')[0];
    const [personality,pitch,rate,pause,preferred] = styles[kind] || styles.owl;
    const face = el('div',{class:'comic-face '+kind,'aria-hidden':'true'},portrait,el('i'));
    const dialog = el('dialog',{class:'humor','aria-labelledby':'comic-title'});
    const status = el('div',{class:'comic-status',role:'status'});
    const stage = el('div',{class:'comic-stage'});
    const bubble = el('div',{class:'comic-bubble',tabindex:'-1','aria-live':'polite'});
    const actions = el('div',{class:'comic-actions'});
    const controls = el('div',{class:'comic-controls'});
    const count = el('small');
    const synth = window.speechSynthesis;
    const supported = !!(synth && window.SpeechSynthesisUtterance);
    let current, mode='Jokes', category='All topics', difficulty='Any level', revealed=false;
    let timer, generation=0, speaking=false, lastLine='', previous=goals(d);
    function persist() {
      try { AppStore.setItem(key,JSON.stringify(d,(_,v)=>v instanceof Set?[...v]:v)); }
      catch { status.textContent='Progress could not be saved on this device.';return; }
      const next=goals(d);
      const won=next.filter((g,i)=>g.count===g.goal && previous[i].count<g.goal);
      if(won.length) status.textContent='New badge! '+won.map(g=>g.icon+' '+g.name).join(' · ');
      previous=next;
    }
    function button(label,fn,cls='') {
      return el('button',{type:'button',class:cls,onclick:fn},label);
    }
    function stop() {
      generation++;
      clearTimeout(timer);
      face.dataset.action='waiting';
      if(speaking) synth.cancel();
      speaking=false;
    }
    function close() { stop();dialog.close();dialog.remove(); }
    function visibility() { if(document.hidden) stop(); }
    let choices=[], replayParts=null;
    const beat=()=>pause*({Bright:1,Gentle:1.15,Lively:.84}[d.style]);
    const speaker=el('select',{'aria-label':'English voice',onchange:()=>{
      stop();d.speaker=speaker.value;persist();refreshVoices();
    }});
    const expression=el('select',{'aria-label':'Speaking style',onchange:()=>{
      stop();d.style=expression.value;persist();
    }},...['Bright','Gentle','Lively'].map(style=>el('option',{value:style},style)));
    expression.value=d.style;
    const note=el('small',{role:'status'});
    const auditions=el('section',{class:'auditions'});
    const sample='Hi! I’m so happy you’re here. Let’s learn something amazing together!';
    function selectedVoice() {
      return choices.find(v=>voiceId(v)===d.speaker) || choices[0];
    }
    function refreshVoices() {
      if(!supported) return;
      try { choices=englishVoices(synth.getVoices(),navigator.language); }
      catch { choices=[]; }
      const preferredVoice=selectedVoice();
      const options=choices.map(v=>el('option',{value:voiceId(v)},v.name+(v.localService?'':' · Online')));
      speaker.replaceChildren(...(options.length?options:[el('option',{value:''},'Device default')]));
      speaker.disabled=choices.length<2;
      speaker.value=preferredVoice?voiceId(preferredVoice):'';
      note.textContent=preferredVoice===choices[0] && preferredVoice?'Recommended voice':'';
      if(choices.length===1) note.textContent='Only one English voice is available here. Add English voices in device settings, then reopen this menu.';
      if (!choices.length) note.textContent='No matching voices installed. Using the device default.';
      note.hidden=!note.textContent;
      auditions.hidden=choices.length<2;
      auditions.replaceChildren(...choices.slice(0,5).map(v=>{
        const play=button('▶ '+v.name,()=>speak(sample,null,true,'story',v));
        play.disabled=!S.sound;
        play.setAttribute('aria-label','Preview '+v.name);
        return play;
      }));
    }
    const preview=button('Preview',()=>speak(sample,null,true));
    const settings=el('details',{class:'comic-settings'},
      el('summary',{},'Voice settings'),
      el('div',{},el('label',{},'Voice',speaker),el('label',{},'Style',expression),preview),note,auditions);
    settings.hidden=!supported;
    settings.addEventListener('toggle',()=>{
      if(settings.open) {
        stop();refreshVoices();settings.scrollIntoView({block:'nearest'});
      } else stop();
    });
    refreshVoices();
    synth?.addEventListener?.('voiceschanged',refreshVoices);
    window.addEventListener('online',refreshVoices);
    window.addEventListener('offline',refreshVoices);
    function speak(line,after,force=false,mood='story',audition=null) {
      stop();
      if(!supported || !S.sound || (!d.voice && !force) || document.hidden) return false;
      const token=generation;
      function finish(ok) {
        if(token!==generation) return;
        stop();
        if(ok) after?.();
        else status.textContent='Voice unavailable. You can still play by reading along.';
      }
      try {
        const u=new SpeechSynthesisUtterance(line);
        u.lang='en-US';
        const prosody=delivery(pitch,rate,d.style,mood);
        u.rate=prosody.rate;u.pitch=prosody.pitch;
        const voice=audition || selectedVoice();
        if(voice) { u.voice=voice; u.lang=voice.lang; }
        u.onstart=()=>{if(token===generation) face.dataset.action='talk';};
        u.onend=()=>{if(token===generation){speaking=false;finish(true);}};
        u.onerror=()=>finish(false);
        speaking=true;
        timer=setTimeout(()=>finish(false),15000);
        synth.speak(u);
        return true;
      } catch { finish(false);return false; }
    }
    function laugh() {
      face.dataset.action='laugh';
      SND.giggle(pitch);
      timer=setTimeout(()=>face.dataset.action='waiting',950);
    }
    const voiceBtn=button('',()=>{
      d.voice=!d.voice;
      stop();persist();audioLabels();
      if(d.voice && lastLine) replayLine();
    });
    function replayLine() {
      if(!replayParts) return speak(lastLine,null,true);
      const [setup,answer]=replayParts;
      speak(setup,()=>{
        timer=setTimeout(()=>speak(answer,laugh,true,'answer'),beat());
      },true,'ask');
    }
    const replay=button('↻ Replay',replayLine);
    const mute=button('',()=>{stop();toggleSound();audioLabels();refreshVoices();});
    function audioLabels() {
      mute.textContent=S.sound?'Mute':'Unmute';
      voiceBtn.textContent=supported?'Read aloud '+(S.sound && d.voice?'on':'off'):'Text only';
      voiceBtn.disabled=!supported || !S.sound;
      voiceBtn.setAttribute('aria-pressed',String(supported && !!S.sound && d.voice));
      preview.disabled=!supported || !S.sound;
      preview.textContent=S.sound?'Preview':'Unmute to preview';
      replay.disabled=!supported || !S.sound || !lastLine;
    }
    function line(text,spoken=text) {
      bubble.replaceChildren(el('strong',{},text));lastLine=spoken;audioLabels();
      bubble.focus({preventScroll:true});
    }
    function start() {
      replayParts=null;stop();revealed=false;status.textContent='';actions.replaceChildren();
      face.dataset.action='waiting';
      stage.replaceChildren(face,bubble,actions);
      dialog.scrollTop=0;
    }
    function reactions() {
      const id=current.id;
      function toggle(group,opposite) {
        if(d[group].has(id)) d[group].delete(id);
        else {
          d[group].add(id);
          if(opposite) d[opposite].delete(id);
          else d.saved.add(id);
        }
        persist();refresh();
      }
      const fav=button('',()=>toggle('favorites'));
      const yes=button('😂 Funny',()=>toggle('liked','disliked'));
      const no=button('😐 Not for me',()=>toggle('disliked','liked'));
      function refresh() {
        fav.textContent=d.favorites.has(id)?'♥ Saved':'♡ Save';
        for(const [b,set] of [[fav,d.favorites],[yes,d.liked],[no,d.disliked]]) b.setAttribute('aria-pressed',String(set.has(id)));
        updateCount();
      }
      refresh();
      actions.replaceChildren(button(mode==='Favorites'?'My favorites':'Another joke',next,'primary'),fav,yes,no);
    }
    function punchline() {
      if(revealed) return;
      stop();revealed=true;
      const {id,question,answer,category:topic}=current;
      d.heard.add(id);
      if(mode!=='Favorites') {d.cycle.add(id);d.last=id;}
      persist();
      const setup=topic==='Knock-knock'?'Knock, knock! Who’s there? '+question+'. '+question+' who?':question;
      replayParts=[setup,answer];
      line(setup,setup+' '+answer);
      bubble.append(el('div',{},answer));
      reactions();
      if(!speak(answer,laugh,false,'answer')) laugh();
    }
    function tell(joke) {
      start();current=joke;
      const {question,category:topic,tricky}=joke;
      count.textContent=topic+' · '+(tricky?'Word challenge':'Easy');
      if(topic==='Knock-knock') {
        line('Knock, knock!');
        actions.append(button('Who’s there?',()=>{
          line(question+'!');
          actions.replaceChildren(button(question+' who?',punchline,'primary'));
          speak(lastLine);
        },'primary'));
        speak(lastLine);
      } else {
        line(question);
        actions.append(button('Punchline!',punchline,'primary'));
        const intro=Math.random()<.22 ? pick(['Oh, I’ve got one! ','Ready? ','Listen to this! ']) : '';
        speak(intro+question,()=>{timer=setTimeout(punchline,beat());},false,'ask');
      }
    }
    function riddle() {
      if(d.played.size===riddles.length) d.played.clear();
      const pool=riddles.filter(r=>!d.played.has(r.id));
      const remaining=pool.filter(r=>!d.solved.has(r.id));
      current=pick(remaining.length?remaining:pool);
      const {question,hint,answer,id,others}=current;
      line(question);
      speak((Math.random()<.4?'Hmm… ':'')+question,null,false,'ask');
      const hintBtn=button('💡 Hint',()=>{
        bubble.append(el('small',{},hint));hintBtn.disabled=true;speak('Here’s a clue. '+hint,null,false,'think');
      });
      function finish(correct) {
        if(revealed) return;
        status.textContent='';
        revealed=true;d.played.add(id);
        if(correct) d.solved.add(id);
        persist();updateCount();
        line(question,question+' '+answer);
        const result=(correct?'You got it! ':'Answer: ')+answer;
        bubble.append(el('div',{},result));
        actions.replaceChildren(button('Next riddle',next,'primary'));
        const spoken=correct?pick(['Ta-da! ','You got it! ','Nice thinking! '])+answer:result;
        if(!speak(spoken,correct?laugh:null,false,correct?'cheer':'answer') && correct) laugh();
      }
      for(const option of shuffle([answer,...others])) {
        actions.append(button(option,event=>{
          if(option===answer) finish(true);
          else {
            stop();event.currentTarget.disabled=true;
            status.textContent=hintBtn.disabled?'Try again!':'Try again, or ask for a hint.';
            if(!speak(pick(['Oops! Try again.','Hmm… Have another go.']),null,false,'think')) SND.bad();
          }
        },'choice'));
      }
      actions.append(hintBtn,button('Show answer',()=>finish(false)));
    }
    function updateCount() {
      count.textContent=mode==='Favorites'?d.favorites.size+' saved':mode==='Riddles'?d.solved.size+' of '+riddles.length+' solved':d.heard.size+' of '+jokes.length+' enjoyed';
    }
    function next() {
      updateCount();lastLine='';audioLabels();
      if(mode!=='Jokes') start();
      if(mode==='Riddles') {riddle();return;}
      if(mode==='Favorites') {
        const list=el('div',{class:'comic-list'});
        for(const joke of jokes.filter(j=>d.favorites.has(j.id))) list.append(button(joke.category==='Knock-knock'?'Knock, knock! '+joke.question:joke.question,()=>tell(joke)));
        if(!list.childElementCount) list.append(el('p',{},'Tap ♡ Save after a punchline to keep a joke here.'));
        stage.replaceChildren(list);return;
      }
      if(d.cycle.size===jokes.length) d.cycle.clear();
      const pool=jokes.filter(j=>!d.cycle.has(j.id) && (category==='All topics'||category===j.category)
        && (difficulty==='Any level'||j.tricky===(difficulty==='Word challenge')));
      if(!pool.length) {
        start();line('You’ve finished this selection!');
        actions.append(button('Try all jokes',()=>{category='All topics';difficulty='Any level';render();},'primary'));
        return;
      }
      const path=recentPractice();
      const topic=humorTopic || (path.startsWith('math/')?'Math':path.startsWith('coding/')?'Computers':null);
      const fresh=pool.filter(j=>j.id!==d.last && j!==current);
      tell(draw(fresh.length?fresh:pool,d,preferred,topic));
    }
    function select(label,values,value,change) {
      const menu=el('select',{'aria-label':label,onchange:e=>{change(e.target.value);next();}},
        ...values.map(v=>el('option',{value:v},v)));
      menu.value=value;return menu;
    }
    const tabs=el('div',{class:'comic-tabs'});
    function render() {
      tabs.replaceChildren(...['Jokes','Riddles','Favorites'].map(tab=>{
        const b=button(tab,()=>{mode=tab;render();});
        b.setAttribute('aria-pressed',String(mode===tab));return b;
      }));
      controls.replaceChildren();
      if(mode==='Jokes') controls.append(select('Joke category',['All topics',...categories],category,v=>category=v),
        select('Joke difficulty',['Any level','Easy','Word challenge'],difficulty,v=>difficulty=v));
      next();
    }
    dialog.append(el('div',{class:'comic-head'},el('h2',{id:'comic-title'},(Pet.state?.name||'Ollie')+' · '+personality),button('Close',close)),
      tabs,controls,count,stage,status,el('div',{class:'comic-audio'},voiceBtn,replay,mute),settings);
    document.body.append(dialog);
    dialog.addEventListener('cancel',stop);
    dialog.addEventListener('close',()=>{
      stop();dialog.remove();
      synth?.removeEventListener?.('voiceschanged',refreshVoices);
      window.removeEventListener('online',refreshVoices);
      window.removeEventListener('offline',refreshVoices);
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('hashchange',close);
      window.removeEventListener('pagehide',close);
    },{once:true});
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('hashchange',close);
    window.addEventListener('pagehide',close);
    if (options?.voiceOnly) {
      dialog.querySelector('h2').textContent='Voice settings';
      tabs.remove();controls.remove();count.remove();stage.remove();replay.remove();
      audioLabels();
      if (supported) settings.open=true;
      else status.textContent='Read aloud is unavailable on this device.';
    }
    dialog.showModal();
    if (!options?.voiceOnly) render();
  }
  function encourage(message) {
    const kind=Pet.portrait('comic-pet')?.getAttribute('src').slice(4,-4).split('-')[0] || 'owl';
    const line=({owl:'Hoot hoot! ',cat:'Purr-fect effort! ',dragon:'Roar! ',egg:'Big stretch! ',kitten:'Meow! '})[kind]+message;
    const d=read();
    if(S.sound && d.voice && window.speechSynthesis && !speechSynthesis.speaking) {
      try {
        const [,pitch,rate]=styles[kind] || styles.owl;
        const u=new SpeechSynthesisUtterance(line);
        Object.assign(u,delivery(pitch,rate,d.style,'cheer'));
        const voices=englishVoices(speechSynthesis.getVoices(),navigator.language);
        u.voice=voices.find(v=>voiceId(v)===d.speaker) || voices[0] || null;
        u.lang=u.voice?.lang || 'en-US';
        speechSynthesis.speak(u);
      } catch { /* Keep the visual cheer on devices without speech. */ }
    }
    return petCheer(line) || el('p',{class:'award-news'},'🦉 '+line);
  }
  function toggleVoice() {
    const voice=!read().voice;
    if(!voice) window.speechSynthesis?.cancel();
    try {
      const saved=JSON.parse(AppStore.getItem(key)) || {};
      AppStore.setItem(key,JSON.stringify({...saved,voice}));
    } catch { toast('Could not save read aloud settings.'); }
  }
  return {open,goals,encourage,toggleVoice,get readAloud(){return read().voice;}};
})();
