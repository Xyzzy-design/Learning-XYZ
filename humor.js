'use strict';
const Humor = (() => {
  const {jokes,riddles} = HumorLibrary;
  const categories = [...new Set(jokes.map(j => j.category))];
  const key = 'learningPlayground.humor.v1';
  const styles = {
    owl:['Clever',1.05,.94,1500,'Silly'],
    cat:['Playful',1.18,1,1200,'Animals'],
    dragon:['Mischievous',.88,.93,2200,'Knock-knock'],
    kitten:['Silly',1.3,1.02,1200,'Silly'],
    egg:['Sleepy',.96,.83,1900,'Animals']
  };
  const ids = new Set(jokes.map(j=>j.id));
  const puzzles = new Set(riddles.map(r=>r.id));
  function read() {
    let data;
    try { data = JSON.parse(localStorage.getItem(key)); } catch { /* Play without storage. */ }
    const list = (name, valid=ids) => new Set(Array.isArray(data?.[name]) ? data[name].filter(id=>valid.has(id)) : []);
    return {
      heard:list('heard'), cycle:list('cycle'), favorites:list('favorites'),
      saved:list('saved'), liked:list('liked'), disliked:list('disliked'),
      played:list('played',puzzles), solved:list('solved',puzzles),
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
  function open() {
    const d = read();
    const portrait = Pet.portrait('comic-pet') || el('img',{src:'pet-owl.svg',alt:'',class:'comic-pet'});
    const kind = portrait.getAttribute('src').slice(4,-4);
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
      try { localStorage.setItem(key,JSON.stringify(d,(_,v)=>v instanceof Set?[...v]:v)); }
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
    function speak(line,after,force=false) {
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
        u.lang='en-US';u.rate=rate;u.pitch=pitch;
        const voice=synth.getVoices().find(v=>v.localService && /^en[-_]/i.test(v.lang));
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
      if(S.sound) phrase([510,720,530,760].map(f=>f*pitch),.11,.13,'sine',.065,.64);
      timer=setTimeout(()=>face.dataset.action='waiting',950);
    }
    const voiceBtn=button('',()=>{
      d.voice=!d.voice;
      stop();persist();audioLabels();
      if(d.voice && lastLine) speak(lastLine);
    });
    const replay=button('↻ Replay',()=>speak(lastLine,undefined,true));
    const mute=button('',()=>{stop();$('#btnSound').click();audioLabels();});
    function audioLabels() {
      mute.textContent=S.sound?'Mute':'Unmute';
      voiceBtn.textContent=supported?'Read aloud '+(S.sound && d.voice?'on':'off'):'Text only';
      voiceBtn.disabled=!supported || !S.sound;
      voiceBtn.setAttribute('aria-pressed',String(supported && !!S.sound && d.voice));
      replay.disabled=!supported || !S.sound || !lastLine;
    }
    function line(text,spoken=text) {
      bubble.replaceChildren(el('strong',{},text));lastLine=spoken;audioLabels();
      bubble.focus({preventScroll:true});
    }
    function start() {
      stop();revealed=false;status.textContent='';actions.replaceChildren();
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
      line(setup,setup+' '+answer);
      bubble.append(el('div',{},answer));
      reactions();
      if(!speak(answer,laugh)) laugh();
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
        speak(question,()=>{timer=setTimeout(punchline,pause);});
      }
    }
    function riddle() {
      if(d.played.size===riddles.length) d.played.clear();
      const pool=riddles.filter(r=>!d.played.has(r.id));
      const remaining=pool.filter(r=>!d.solved.has(r.id));
      current=pick(remaining.length?remaining:pool);
      const {question,hint,answer,id,others}=current;
      line(question);speak(question);
      const hintBtn=button('💡 Hint',()=>{
        bubble.append(el('small',{},hint));hintBtn.disabled=true;speak(hint);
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
        if(!speak(result,correct?laugh:null) && correct) laugh();
      }
      for(const option of shuffle([answer,...others])) {
        actions.append(button(option,event=>{
          if(option===answer) finish(true);
          else {
            stop();event.currentTarget.disabled=true;
            status.textContent='Try again, or ask for a hint.';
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
      tabs,controls,count,stage,status,el('div',{class:'comic-audio'},voiceBtn,replay,mute));
    document.body.append(dialog);
    dialog.addEventListener('cancel',stop);
    dialog.addEventListener('close',()=>{
      stop();dialog.remove();
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('hashchange',close);
      window.removeEventListener('pagehide',close);
    },{once:true});
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('hashchange',close);
    window.addEventListener('pagehide',close);
    dialog.showModal();render();
  }
  return {open,goals};
})();
