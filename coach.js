'use strict';
// The coach keeps learning evidence separate from the star ledger. Ordinary
// games and short lessons submit one observation per question, never per tap.
const Coach = (() => {
  const KEY = 'learningPlayground.coach.v1';
  const mathSkills = {add:'Addition',sub:'Subtraction',mul:'Multiplication',div:'Division',frac:'Fractions'};
  const groups = [Object.keys(mathSkills),Object.keys(CodingSubject.activities)];
  const names = {...mathSkills,...Object.fromEntries(Object.entries(CodingSubject.activities).map(([id,a])=>[id,a.title]))};
  const tasks = new Map(CodingSubject.bank.map(t=>[t.id,t]));
  const levelOK = n => Number.isInteger(n) && n>=1 && n<=4;
  const isMath = id => Object.hasOwn(mathSkills,id);
  const keyOf = q => JSON.stringify([q.skill,q.level,q.code || q.problem.text,q.problem?.visual?.shaded]);
  const today = () => {
    const d = new Date();
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
  };
  let session = null, warning = '';
  function validItem(q) {
    if (!q || !levelOK(q.level)) return false;
    if (!isMath(q.skill)) {
      const task = tasks.get(q.code);
      return task && task.family===q.skill && task.level===q.level;
    }
    const p=q.problem;
    if (!p || p.op!==q.skill || typeof p.text!=='string' || typeof p.hint!=='string' ||
        !Number.isSafeInteger(p.ans) || p.ans<0) return false;
    if (p.op!=='frac') return Array.isArray(p.operands) && p.operands.length===2 && p.operands.every(Number.isSafeInteger);
    if (p.visual) return Number.isInteger(p.visual.denominator) && p.visual.denominator>=2 && p.visual.denominator<=24;
    return Array.isArray(p.fractionTokens) && [3,5].includes(p.fractionTokens.length) &&
      p.fractionTokens.every((v,i)=>i%2 ? typeof v==='string' : Number.isInteger(v?.denominator) && v.denominator>0);
  }
  const qualifies=a=>a.length>=5 && a.filter(Boolean).length>=.9*a.length;
  function load() {
    const data={version:1,skills:{},queue:[],day:'',finished:[]};
    try {
      const old = JSON.parse(AppStore.getItem(KEY));
      if (!old) return data;
      if (old.version!==1) throw Error('Unsupported practice records');
      for (const id of Object.keys(names)) {
        const record=old.skills?.[id];
        if (!levelOK(record?.level)) continue;
        const levels={};
        for (let l=1;l<=4;l++) {
          const samples=record.levels?.[l];
          if (Array.isArray(samples)) levels[l]=samples.filter(n=>n===0||n===1).slice(-10);
        }
        // Honor evidence from older saves without changing the opening balance.
        const mastered={};
        for(let l=1;l<=4;l++) {
          if(record.mastered?.[l]==='earned') mastered[l]='earned';
          else if(record.mastered?.[l]==='prior' || qualifies(levels[l]||[])) mastered[l]='prior';
        }
        data.skills[id]={level:record.level,levels,mastered,at:Number.isFinite(record.at)?record.at:0};
      }
      if (Array.isArray(old.queue)) data.queue=old.queue.filter(validItem).slice(-60);
      if (old.day===today() && Array.isArray(old.finished)) {
        data.day=old.day; data.finished=old.finished.filter(k=>['review','practice','mix'].includes(k));
      }
    } catch { warning='Practice records could not be read. This session will stay on this device until you reload.'; }
    return data;
  }
  const data=load();
  function persist() {
    if (warning) return;
    try { AppStore.setItem(KEY,JSON.stringify(data)); }
    catch { warning='There is no room to save practice records. This session will be lost on reload.';toast(warning); }
  }
  function daily() {
    const day=today();
    if (data.day!==day) { data.day=day;data.finished=[]; }
    return data.finished;
  }
  function observe(q,reason,answer) {
    const solo=reason==='solo';
    const r=data.skills[q.skill] ||= {levels:{}};
    r.level=q.level; r.at=Date.now();
    const samples=r.levels[q.level] ||= [];
    samples.push(solo?1:0);
    if (samples.length>10) samples.shift();
    if (solo && qualifies(samples)) (r.mastered ||= {})[q.level] ||= 'earned';
    const key=keyOf(q);
    data.queue=data.queue.filter(item=>keyOf(item)!==key);
    if (!solo) {
      const {reward,...item}=q;
      data.queue.push({...item,reason,answer});
      if(data.queue.length>60) data.queue.shift();
    }
    persist();
  }
  function mastery(id) {
    return Object.keys(data.skills[id]?.mastered||{}).map(Number);
  }
  function milestones() {
    const list=[];
    for (const [id,r] of Object.entries(data.skills)) {
      const earned=mastery(id).filter(l=>r.mastered[l]==='earned');
      for(const l of earned) list.push(['mastery/'+id+'/'+l,names[id]+' · Level '+l+' mastered',15]);
      if (earned.length && mastery(id).length===4) list.push(['mastery/'+id+'/all',names[id]+' · All levels mastered',30]);
    }
    return list;
  }
  function testMastery(id,level) {
    if(!AppStore.sandbox || !Object.hasOwn(names,id) || !levelOK(level)) throw Error('Invalid test');
    const r=data.skills[id] ||= {levels:{}};
    r.level=level;
    (r.mastered ||= {})[level]='prior';
    r.levels[level]=[1,1,1,1,1];
    persist();
  }
  function mathItem(p,level) {
    const {op,text,ans,hint,visual,fractionTokens,operands,missing}=p;
    return {skill:op,level,problem:{op,text,ans,hint,visual,fractionTokens,operands,missing}};
  }
  function codeItem(t) {return {skill:t.family,level:t.level,code:t.id};}
  function stats(id) {
    const r=data.skills[id], level=r?.level || (isMath(id)?S.level:CodingSubject.state.level);
    const samples=r?.levels[level] || [], n=samples.length, wins=samples.reduce((a,b)=>a+b,0);
    const rate=n?wins/n:0;
    const mastered=n>=5 && rate>=.9;
    const needs=n>=5 && rate<.6;
    const target=mastered?Math.min(4,level+1):needs?Math.max(1,level-1):level;
    const pending=data.queue.filter(q=>q.skill===id).length;
    const status=!n?'New':n<5?'Getting started':mastered?'Mastered':needs?'Needs practice':'Building';
    return {id,level,target,n,wins,status,rate,pending,at:r?.at || 0};
  }
  function rank(ids) {
    return ids.map(stats).sort((a,b)=>b.pending-a.pending ||
      (a.n?a.rate:.65)-(b.n?b.rate:.65) || a.at-b.at);
  }
  function focus(group) {
    return rank(group==='math'?groups[0]:group==='coding'?groups[1]:groups.flat())[0];
  }
  function title(path) {
    if (path==='learn/review') return 'Mistake review';
    if (path==='learn/mix') return 'Mixed challenge';
    const review=path.match(/^learn\/review\/([a-z]+)$/);
    if (review && Object.hasOwn(names,review[1])) return names[review[1]]+' review';
    const [,kind,id,l,extra]=path.split('/');
    return kind==='skill' && extra===undefined && Object.hasOwn(names,id) && /^[1-4]$/.test(l) ? names[id]+' practice' : '';
  }
  function lessonPath(s) {return 'learn/skill/'+s.id+'/'+s.target;}
  function button(text,path,cls='coach-action') {
    return el('button',{type:'button',class:cls,onclick:()=>navigate(path)},text);
  }
  function reason(s) {
    if (!s.n) return 'Try five questions to find your level.';
    const result=s.wins+' of '+s.n+' independently at Level '+s.level+'. ';
    if (s.n<5) return result+'Try a few more.';
    if (s.target>s.level) return result+'Try the next level.';
    if (s.target<s.level) return result+'Review the basics first.';
    return result+(s.status==='Mastered'?'Keep this skill fresh.':'Stay at this level.');
  }
  function shortcut() {
    const s=focus(), n=data.queue.length;
    return el('button',{id:'coachShortcut',type:'button',onclick:()=>navigate('learn')},
      el('span',{},el('strong',{},'My learning plan'),el('small',{},warning || (n ? n+' to review · ' : '') + 'Try '+names[s.id]+' at Level '+s.target)),
      el('b',{},'Open plan →'));
  }
  function link(group) {
    const s=focus(group);
    return el('div',{class:'coach-link'},el('div',{},el('strong',{},'Suggested · '+names[s.id]+' · Level '+s.target),
      el('small',{},reason(s)),el('small',{},SmartStars.quote(s.id,s.target,5))),button('Practice 5',lessonPath(s)),button('My plan','learn','coach-secondary'));
  }
  function reviewLink() {return button('Review mistakes ('+data.queue.length+')','learn/review');}
  function skillCard(id) {
    const s=stats(id);
    const history=Object.entries(data.skills[id]?.levels || {}).filter(([,a])=>a.length);
    const select=el('select',{'aria-label':'Practice level for '+names[id]},...[1,2,3,4].map(l=>
      el('option',{value:l},'Level '+l+' · '+SmartStars.quote(id,l,5))));
    select.value=String(s.target);
    return el('article',{class:'coach-skill'},el('strong',{},names[id]),el('span',{},s.status+' · Level '+s.level),
      el('progress',{'aria-label':names[id]+' independent answers',max:s.n||1,value:s.wins}),
      el('p',{},reason(s)),
      history.length ? el('details',{},el('summary',{},'See levels'),el('ul',{},...history.map(([level,a])=>
        el('li',{},'Level '+level+' · '+a.filter(Boolean).length+' of '+a.length+' on your own')))) : null,
      el('div',{},select,el('button',{class:'coach-action',onclick:()=>navigate('learn/skill/'+id+'/'+select.value)},'Start')));
  }
  function notebook() {
    const skills=[...new Set(data.queue.map(q=>q.skill))];
    return el('details',{class:'coach-notebook'},el('summary',{},'Review by skill · '+data.queue.length+' saved'),
      ...skills.map(id=>{
        const items=data.queue.filter(q=>q.skill===id);
        return el('article',{},el('div',{},el('strong',{},names[id]+' · '+items.length),
          ...items.slice(0,5).map(q=>el('small',{},'Level '+q.level+' · '+
            (q.problem?.text || tasks.get(q.code).prompt)+' · '+(q.reason==='hint'?'Used help':'Tried again')))),
          button('Review '+Math.min(5,items.length),'learn/review/'+id));
      }));
  }
  function dashboard() {
    const s=focus(), n=data.queue.length, done=daily();
    const step=(id,label,detail,path)=>el('article',{class:'coach-step'},
      el('small',{},done.includes(id)?'✓ '+({practice:'Skill practice',mix:'Mixed practice',review:'Review'})[id]+' done today':id==='review'&&!n?'All caught up':'Today'),
      el('h2',{},label),el('p',{},detail),path?button(done.includes(id)?'Try again →':'Start →',path):null);
    const root=$('#learningPlan');
    root.replaceChildren(subjectBackBar('My learning plan'),
      el('p',{},'Choose a short, untimed activity. Stars depend on the skill and level. Partial stars carry over.'),
      ...(warning?[el('p',{role:'alert'},warning)]:[]),
      el('div',{class:'coach-grid'},
        step('review','Mistake review',n?(n>5?'Try 5 of '+n+' saved questions.':'Try '+n+' saved '+(n===1?'question.':'questions.'))+' Solve without help to clear each one.':'Questions with mistakes or hints will appear here.',n?'learn/review':null),
        step('practice','Focus on '+names[s.id],'5 questions · Level '+s.target+' · '+SmartStars.quote(s.id,s.target,5)+'. '+reason(s),lessonPath(s)),
        step('mix','Mixed challenge','6 questions alternating Math and Computer Science.','learn/mix')),
      ...(n?[notebook()]:[]),el('h2',{},'My skills'),
      el('p',{},'Your last 10 first attempts at each level guide your plan. With at least 5 answers, 90% independent earns mastery and below 60% suggests an easier level. You can always choose your own.'),
      ...groups.map((ids,i)=>el('section',{},el('h3',{},i?'Computer Science':'Math'),
        el('div',{class:'coach-grid'},...ids.map(skillCard)))));
    show('learningPlan');focusHeading();
  }
  function steps(p) {
    if (p.type==='robot') {
      const dirs={E:'east',N:'north',W:'west',S:'south'};
      return ['Start at the bottom left.',...p.solution.map(([d,n])=>'Move '+n+' '+(n===1?'square':'squares')+' '+dirs[d]+'.'),'Check that you reach the star without touching a wall.'];
    }
    if (p.type==='sorting') return [...p.items.map(item=>item.name+' · '+([2,4].includes(p.level)?
      item.measurements.slice().reverse().join(' − '):item.measurements.join(' + '))+' = '+item.score),p.explanation];
    if (p.type==='bits') return ['Read the switches from left to right as 8, 4, 2 and 1.',
      'Turn on '+[8,4,2,1].filter(v=>p.target&v).join(' and ')+'. Leave the others off.',p.explanation];
    if (p.type==='choice') return [p.context,p.explanation,'Choose “'+p.options[p.answer]+'”.'];
    if (p.visual) return ['Count all '+p.visual.denominator+' equal parts.','Count the '+p.visual.shaded+' shaded parts.','Write '+p.ans+' above the fraction bar.'];
    if (p.fractionTokens) {
      const [a,op,b]=p.fractionTokens, d=p.fractionTokens.at(-1).denominator;
      const convert=f=>f.numerator+'/'+f.denominator+' = '+(f.numerator*(d/f.denominator))+'/'+d;
      if (op==='=') return ['Multiply both parts by '+(d/a.denominator)+'.',convert(a),'Enter '+p.ans+' as the numerator.'];
      return ['Use '+d+' as the common denominator.',convert(a)+' and '+convert(b)+'.',
        (a.numerator*(d/a.denominator))+' '+op+' '+(b.numerator*(d/b.denominator))+' = '+p.ans+'. Keep the denominator '+d+'.'];
    }
    const [a,b]=p.operands;
    if (p.op==='add'||p.op==='sub') {
      const sign=p.op==='add'?1:-1;
      let value=a;
      return ['Start with '+a+'.',...(parts(b).length?parts(b):[0]).map(part=>{
        const old=value; value+=sign*part;
        return old+(sign===1?' + ':' − ')+part+' = '+value;
      })];
    }
    if (p.op==='mul'&&!p.missing) {
      const factors=a<10&&a>1?[a-1,1]:parts(a);
      if (!a||!b) return ['One factor is zero.','The product is 0.'];
      return ['Make '+a+' groups of '+b+'.',...factors.map(x=>x+' × '+b+' = '+x*b),
        'Total · '+factors.map(x=>x*b).join(' + ')+' = '+p.ans];
    }
    const known=p.missing?b:a;
    return ['Multiplication and division undo each other.',
      'Divide the total by the known number. '+a*b+' ÷ '+known+' = '+p.ans,
      'Check · '+a+' × '+b+' = '+a*b];
  }
  function explanation(p,onHelp) {
    const detail=el('details',{class:'coach-help'},el('summary',{},'Show the steps'),
      el('ol',{},...steps(p).map(text=>el('li',{},text))));
    if (onHelp) detail.querySelector('summary').addEventListener('click',()=>{ if (!detail.open) onHelp(); });
    return detail;
  }
  function generate(id,level,count) {
    if (isMath(id)) return makeRound(id,level).slice(0,count).map(p=>mathItem(p,level));
    const candidates=CodingSubject.bank.filter(t=>t.family===id && t.level===level);
    return shuffle(candidates).slice(0,count).map(codeItem);
  }
  function build(path) {
    if (path.startsWith('learn/review')) {
      const id=path.split('/')[2];
      return data.queue.filter(q=>!id || q.skill===id).slice(0,5);
    }
    if (path==='learn/mix') {
      const lists=groups.map(rank);
      return [0,1,2].flatMap(i=>lists.map(list=>generate(list[i].id,list[i].target,1)[0]));
    }
    const [, ,id,l]=path.split('/');
    return generate(id,Number(l),5);
  }
  function open(path) {
    if (!title(path)) { dashboard(); return; }
    const items=build(path).map(q=>({...q}));
    if (!items.length) { history.replaceState(null,'','#learn'); dashboard(); return; }
    for(const q of items) q.reward=SmartStars.plan(q.skill,q.level);
    session={path,items,index:0,done:0,solo:0,stars:0};
    renderItem();
  }
  function renderItem() {
    const run=session, index=run.index, q=run.items[index], p=q.problem || tasks.get(q.code);
    const root=$('#learningPlan'), total=run.items.length;
    const active=()=>session===run && run.index===index && run.done===index;
    const feedback=el('p',{class:'feedback',id:'coachFeedback',role:'status'});
    const next=el('button',{class:'coach-action',id:'coachNext',onclick:()=>{
      if (session!==run || run.index!==index || run.done!==index+1) return;
      if (++run.index===total) finishLesson(run);
      else renderItem();
    }},index+1===total?'See results':'Next question →');
    next.hidden=true;
    let first='';
    function record(reason,answer) {
      if (!active() || first) return;
      first=reason;
      observe(q,reason,answer);
      if (reason==='solo') run.solo++;
    }
    const hint=el('button',{class:'coach-secondary',id:'coachHint',onclick:()=>{
      if (!active()) return;
      record('hint'); SND.hint(); feedback.textContent=p.hint || p.hints[0];
    }},'Hint');
    const help=explanation(p,()=>record('hint'));
    const progress=el('progress',{max:total,value:index,'aria-label':'Questions solved'});
    function solved() {
      if (!active()) return;
      const earned=run.path.startsWith('learn/review') && first!=='solo' ? 0 :
        q.code ? CodingSubject.earn(q.reward,1,Number(first==='solo')) : earnMathStar(null,q.reward,first==='solo');
      if (!q.code) save();
      updateHeader();
      run.stars+=earned;
      run.done++;progress.value=run.done;
      hint.disabled=true;next.hidden=false;
      feedback.textContent=(first==='solo'?'Solved on your own!':'Good work! Saved for another try.')+(earned?' +'+earned+' ⭐':'');
      if (first!=='solo') help.open=true;
      SND.ok(run.done);next.focus({preventScroll:true});
    }
    const surface=el('div',{class:q.code?'coach-code coding-page':'coach-question'});
    root.replaceChildren(el('div',{class:'bar'},button('← My plan','learn','coach-secondary'),el('h1',{},title(run.path))),
      el('div',{class:'coach-count'},el('strong',{},names[q.skill]+' · Level '+q.level),el('span',{},'Question '+(index+1)+' of '+total),progress),surface);
    if (q.code) {
      CodingSubject.practice(surface,p,feedback,hint,next,{active,record,solved});
      surface.querySelector('.workbench').append(help);
    } else {
      const input=el('input',{id:'coachAnswer',type:'text',inputmode:'numeric',maxlength:6,autocomplete:'off',
        'aria-label':p.fractionTokens?'Missing numerator':'Your answer'});
      const submit=el('button',{class:'coach-action',type:'submit'},'Check');
      const form=el('form',{onsubmit:event=>{
        event.preventDefault();
        if (!active()) return;
        if (!/^\d{1,6}$/.test(input.value.trim())) {feedback.textContent='Enter a whole number.';input.focus();return;}
        const value=Number(input.value);
        if (value!==p.ans) {
          record('retry',value);
          feedback.textContent='Try again. '+p.hint;
          input.select();SND.bad();return;
        }
        record('solo');input.readOnly=true;submit.disabled=true;
        solved();
      }},input,submit);
      surface.append(el('h2',{},p.text));
      if (p.visual) surface.append(el('div',{class:'fraction-strip',style:'grid-template-columns:repeat('+p.visual.denominator+',1fr)',
        role:'img','aria-label':p.visual.shaded+' of '+p.visual.denominator+' parts shaded'},
        ...Array.from({length:p.visual.denominator},(_,i)=>el('span',{class:i<p.visual.shaded?'shaded':''}))));
      surface.append(form,feedback,el('div',{class:'row'},hint,next),help);
      if (Number.isSafeInteger(q.answer)) surface.append(el('small',{},'Your previous answer was '+q.answer+'.'));
    }
    show('learningPlan');focusHeading();
  }
  function finishLesson(run) {
    const kind=run.path.startsWith('learn/review')?'review':run.path==='learn/mix'?'mix':'practice';
    if (!daily().includes(kind)) data.finished.push(kind);
    persist();session=null;
    const skills=[...new Set(run.items.map(q=>q.skill))];
    const panel=el('section',{class:'coach-result'},
      el('h1',{},'Practice complete!'),
      el('p',{},run.solo+' of '+run.done+' solved independently · +'+run.stars+' ⭐'),
      el('p',{},data.queue.length?data.queue.length+' saved for review.':'All caught up on review.'),
      el('div',{class:'row'},button('My learning plan','learn'),data.queue.length?reviewLink():null,button('Home','subjects','coach-secondary')));
    $('#learningPlan').replaceChildren(panel,el('h2',{},'What to try next'),
      el('div',{class:'coach-grid'},...skills.map(skillCard)));
    show('learningPlan');focusHeading();SND.win();confetti();
  }
  return {names,mastery,milestones,testMastery,open,title,shortcut,link,reviewLink,explanation,stats,
    stop(){session=null;},get session(){return session;},get pending(){return data.queue.length;},
    math(p,l,correct,value){observe(mathItem(p,l),correct?'solo':'retry',value);},
    coding(task,reason){observe(codeItem(task),reason);}
  };
})();
