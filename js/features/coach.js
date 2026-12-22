'use strict';
// The coach keeps learning evidence separate from the star ledger. Ordinary
// games and short lessons submit one observation per question, never per tap.
const Coach = (() => {
  const KEY = 'learningPlayground.coach.v1';
  const mathSkills = {add:'Addition',sub:'Subtraction',mul:'Multiplication',div:'Division',frac:'Fractions',...Object.fromEntries(Object.entries(MathLab.games).map(([id,g])=>[id,g.title]))};
  const groups = [Object.keys(mathSkills),Object.keys(CodingSubject.activities)];
  const names = {...mathSkills,...Object.fromEntries(Object.entries(CodingSubject.activities).map(([id,a])=>[id,a.title]))};
  const tasks = new Map(CodingSubject.bank.map(t=>[t.id,t]));
  const levelOK = n => Number.isInteger(n) && n>=1 && n<=4;
  const isMath = id => Object.hasOwn(mathSkills,id);
  const keyOf = q => JSON.stringify([q.skill,q.level,q.code || q.problem.text,q.problem?.visual?.shaded??q.problem?.line?.[0]??q.problem?.diagram]);
  const today = () => {
    const d = new Date();
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
  };
  let session = null, warning = '';
  const validBar=b=>Array.isArray(b)&&b.length===2&&b.every(Number.isInteger)&&b[0]>0&&b[0]<b[1]&&b[1]<=12;
  function validItem(q) {
    if (!q || !levelOK(q.level)) return false;
    if (!isMath(q.skill)) {
      const task = tasks.get(q.code);
      return task && task.family===q.skill && task.level===q.level;
    }
    const p=q.problem;
    if (!p || p.op!==q.skill || typeof p.text!=='string' || typeof p.hint!=='string' ||
        !Number.isSafeInteger(p.ans) || p.ans<0) return false;
    if(p.diagram&&!InteractiveMath.valid(p.diagram))return false;
    if(p.method!==undefined)return typeof p.method==='string' && (!p.hundredths||['cash','decimal'].includes(p.op)) &&
      (!p.line||validBar(p.line)) && (!p.bars||Array.isArray(p.bars)&&p.bars.length===2&&p.bars.every(validBar));
    if (p.op!=='frac') return Array.isArray(p.operands) && p.operands.length===2 && p.operands.every(Number.isSafeInteger);
    if (p.visual) return Number.isInteger(p.visual.denominator) && p.visual.denominator>=2 && p.visual.denominator<=24;
    return Array.isArray(p.fractionTokens) && [3,5].includes(p.fractionTokens.length) &&
      p.fractionTokens.every((v,i)=>i%2 ? typeof v==='string' : Number.isInteger(v?.denominator) && v.denominator>0);
  }
  const qualifies=a=>a.length>=5 && a.filter(Boolean).length>=.9*a.length;
  function load() {
    const data={version:1,skills:{},partial:{},wins:{},recoveries:[],solo:0,queue:[],day:'',finished:[]};
    try {
      const old = JSON.parse(AppStore.getItem(KEY));
      if (!old) return data;
      if (old.version!==1) throw Error('Unsupported practice records');
      for(const [k,items] of Object.entries(old.partial||{})) {
        if(Array.isArray(items) && /^[a-z]+-[1-4]$/.test(k)) data.partial[k]=items.filter(s=>typeof s==='string').slice(-40);
      }
      if(old.wins && typeof old.wins==='object' && !Array.isArray(old.wins)) data.wins=old.wins;
      if(Array.isArray(old.recoveries)) data.recoveries=old.recoveries.filter(k=>typeof k==='string').slice(0,25);
      if(Number.isSafeInteger(old.solo) && old.solo>0) data.solo=old.solo;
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
  function observe(q,reason,answer,review=false) {
    const solo=reason==='solo';
    const key=keyOf(q);
    if(review) {
      if(solo && data.queue.some(item=>keyOf(item)===key)) {
        data.queue=data.queue.filter(item=>keyOf(item)!==key);
        if(data.recoveries.length<25 && !data.recoveries.includes(key)) data.recoveries.push(key);
        persist();
      }
      return;
    }
    // Keep solved opening questions across abandoned rounds and reloads.
    if(q.reward) {
      q.reward.signature=key;
      if(data.partial[q.skill+'-'+q.level]?.includes(key)) {
        q.reward.duplicate=true;
        if(solo) return;
      }
    }
    if(solo) data.solo++;
    const r=data.skills[q.skill] ||= {levels:{}};
    r.level=q.level; r.at=Date.now();
    const samples=r.levels[q.level] ||= [];
    samples.push(solo?1:0);
    if (samples.length>10) samples.shift();
    if (solo && qualifies(samples) && !r.mastered?.[q.level]) {
      (r.mastered ||= {})[q.level]='earned';
      if(q.reward) q.reward.newLevel=true;
    }
    data.queue=data.queue.filter(item=>keyOf(item)!==key);
    if (!solo) {
      const {reward,...item}=q;
      data.queue.push({...item,reason,answer});
      if(data.queue.length>60) data.queue.shift();
    }
    persist();
  }
  function solvedItem(p) {
    if(!p.signature) return;
    const partial=data.partial[p.id+'-'+p.level] ||= [];
    partial.push(p.signature);
    if(partial.length>40) partial.shift();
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
    if(data.recoveries.length>=5) list.push(['learning/review','Five different mistakes solved independently',5]);
    for(const [key,label] of Object.entries(data.wins)) {
      if(typeof label==='string') list.push(['learning/'+key,label,key.startsWith('recommended/')?3:5]);
    }
    return list;
  }
  function complete(plans,solo,mixed=false) {
    for(const q of plans) delete data.partial[q.id+'-'+q.level];
    persist();
    const p=plans[0], accuracy=solo/plans.length;
    if(plans.length<5 || plans.some(q=>q.duplicate)) return;
    if(mixed) {
      if(new Set(plans.map(q=>q.id)).size<2 || accuracy<.8 || plans.some(q=>q.level<q.target)) return;
      const level=Math.min(...plans.map(q=>q.level));
      data.wins['mix/'+level]='Mixed challenge · Level '+level+' and up';
    } else {
      const harder=p.level>p.target;
      if(p.level<p.target || accuracy<(harder ? .8 : .9)) return;
      const kind=harder?'challenge':'recommended';
      data.wins[kind+'/'+p.id+'/'+p.level] ||= names[p.id]+' · L'+p.level+' · '+kind+' · '+Math.round(100*accuracy)+'% independent';
    }
    persist();
  }
  function badges() {
    const skills=Object.keys(names);
    return [
      challenge('Skill star','🌟','Master all four levels of one skill.',Math.max(...skills.map(id=>mastery(id).length)),4),
      challenge('High climber','🏔️','Master Level 4 in three skills.',skills.filter(id=>mastery(id).includes(4)).length,3),
      challenge('Independent thinker','💡','Solve 100 questions on your first try.',data.solo,100),
      challenge('Comeback hero','🌱','Correct 25 different mistakes on your own.',data.recoveries.length,25),
      challenge('Mix master','🎨','Earn mixed bonuses at three levels.',Object.keys(data.wins).filter(k=>k.startsWith('mix/')).length,3),
      challenge('Two worlds','🌍','Master a level in both Math and Computer Science.',groups.filter(ids=>ids.some(id=>mastery(id).length)).length,2)
    ];
  }
  function testReview() {
    if(!AppStore.sandbox) throw Error('Sandbox only');
    for(let i=0;i<5;i++) if(!data.recoveries.includes('test'+i)) data.recoveries.push('test'+i);
    persist();
  }
  function testMastery(id,level,earned=false) {
    if(!AppStore.sandbox || !Object.hasOwn(names,id) || !levelOK(level)) throw Error('Invalid test');
    const r=data.skills[id] ||= {levels:{}};
    r.level=level;
    (r.mastered ||= {})[level]=earned?'earned':'prior';
    r.levels[level]=[1,1,1,1,1];
    persist();
  }
  function mathItem(p,level) {
    const {op,text,ans,hint,visual,fractionTokens,operands,missing,method,hundredths,diagram,line,bars}=p;
    return {skill:op,level,problem:{op,text,ans,hint,visual,fractionTokens,operands,missing,method,hundredths,diagram,line,bars}};
  }
  function codeItem(t) {return {skill:t.family,level:t.level,code:t.id};}
  function stats(id) {
    const r=data.skills[id], level=r?.level || (typeof Activities!=='undefined'?Activities.level(id):isMath(id)?S.level:CodingSubject.state.level);
    const samples=r?.levels[level] || [], n=samples.length, wins=samples.reduce((a,b)=>a+b,0);
    const rate=n?wins/n:0;
    const mastered=qualifies(samples);
    const needs=n>=5 && rate<.6;
    const target=mastered?Math.min(4,level+1):needs?Math.max(1,level-1):level;
    const pending=data.queue.filter(q=>q.skill===id).length;
    const status=!n?'New':n<5?'Getting started':mastered?'Mastered':needs?'Needs practice':'Building';
    return {id,level,target,n,wins,status,rate,pending,at:r?.at || 0};
  }
  function rank(ids) {
    // Give small samples the weight of two extra attempts at the new-skill baseline.
    return ids.map(stats).sort((a,b)=>b.pending-a.pending ||
      (a.n?(a.wins+1.3)/(a.n+2):.65)-(b.n?(b.wins+1.3)/(b.n+2):.65) || a.at-b.at);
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
    if (!s.n) return 'New skill';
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
  const levels=[1,2,3,4];
  function skillDots(id){
    const earned=mastery(id);
    return el('span',{class:'dots51',role:'img','aria-label':'Levels mastered · '+(earned.join(', ')||'none')},
      ...levels.map(l=>el('i',{class:earned.includes(l)?'done':''})));
  }
  function skillDetails(id){
    const s=stats(id), d=Activities.dialog(names[id]+' practice');
    const history=Object.entries(data.skills[id]?.levels||{}).filter(([,a])=>a.length);
    const earned=mastery(id), guidance=Activities.showGrades();
    let selected=s.target;
    const practice=Activities.btn('',()=>{
      d.close();navigate('learn/skill/'+id+'/'+selected);
    },'go51');
    function choose(level){
      selected=level;
      picks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===level)));
      practice.textContent='Practice 5 · Level '+level+' →';
    }
    const picks=levels.map(l=>{
      const option=Activities.btn('',()=>choose(l),'pick51');
      const notes=[];
      if(guidance)notes.push(Activities.grade(id,l));
      if(earned.includes(l))notes.push('✓ Mastered');
      if(s.target===l)notes.push('Recommended');
      option.append(el('strong',{},'Level '+l+' · '+Activities.objective(id,l)),
        el('small',{},[...notes,SmartStars.quote(id,l,5).split(' · ')[0]+' estimated'].join(' · ')));
      return option;
    });
    choose(selected);
    d.append(el('div',{class:'head51'},el('h2',{},Activities.rows[id][0]+' '+names[id]),Activities.btn('Close',()=>d.close())),
      el('p',{},s.n?reason(s):'Choose a level to try this skill.'),...picks,
      el('div',{class:'head51'},practice,s.pending?Activities.btn('Review mistakes',()=>{d.close();navigate('learn/review/'+id);}):null),
      el('details',{},el('summary',{},'See progress'),
        el('p',{},'Star level · '+SmartStars.plan(id,s.level).target),
        history.length?el('ul',{},...history.map(([l,a])=>el('li',{},'Level '+l+' · '+a.filter(Boolean).length+' of '+a.length+' on your own'))):el('p',{},'Your first answers will appear here.')));
    const close=()=>d.close();
    window.addEventListener('hashchange',close);
    d.addEventListener('close',()=>window.removeEventListener('hashchange',close),{once:true});
    d.showModal();
  }
  function skillCard(id){
    const s=stats(id);
    return el('button',{type:'button',class:'skill56',onclick:()=>skillDetails(id)},
      el('strong',{},Activities.rows[id][0]+' '+names[id]),skillDots(id),
      el('span',{},s.n?'Level '+s.target:'New'),el('b',{'aria-hidden':'true'},'›'));
  }
  function categories(subject){
    const ids=groups[subject];
    const sections=new Map();
    for(const id of ids){
      const label=Activities.rows[id][1];
      if(!sections.has(label))sections.set(label,[]);
      sections.get(label).push(id);
    }
    return [...sections].map(([label,skills])=>({label,skills,count:skills.filter(id=>mastery(id).length).length}));
  }
  function skillsPanel(start){
    const panel=el('section',{class:'skills56'}),list=el('div',{class:'groups56'});
    const tabs=['Math','Computer Science'].map((name,i)=>Activities.btn(name,()=>select(i),'coach-secondary'));
    function select(index){
      tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(index===i)));
      list.replaceChildren(...categories(index).map(({label,skills,count})=>
        el('details',{class:'fold56'},el('summary',{},label,el('small',{},count+' of '+skills.length)),
          ...skills.map(skillCard))));
    }
    select(start);
    panel.append(el('div',{class:'head51'},el('h2',{tabindex:-1},'My skills'),
      el('div',{class:'tabs56',role:'group','aria-label':'Choose a subject'},...tabs)),
      el('p',{},'Counts show skills with at least one level mastered.'),list);
    return panel;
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
  function dashboard(){
    const s=focus(), n=data.queue.length, done=daily();
    const mixStars=groups.flatMap(ids=>rank(ids).slice(0,3)).reduce((sum,s)=>sum+SmartStars.preview(SmartStars.plan(s.id,SmartStars.targetFor(s.id)),1),0);
    const skills=skillsPanel(isMath(s.id)?0:1);
    const intro=el('details',{class:'fold56 intro56'},el('summary',{},'🦉 How Ollie makes your plan'),
      el('ol',{},el('li',{},'Choose a skill you want to learn.'),el('li',{},'Try five questions in that skill.'),
        el('li',{},'I’ll suggest what to practice next. You can always choose another level.')));
    if(!Activities.read().planIntroSeen){
      intro.open=true;Activities.put('planIntroSeen',true);
    }
    const recommended=Activities.labeled(el('p'),s.id,s.target,'Level '+s.target,' · '+Activities.objective(s.id,s.target));
    const hero=el('section',{class:'next56'},
      el('div',{},el('strong',{},done.includes('practice')?'✓ Practiced today · Try another':'Your next adventure'),
        el('h2',{},Activities.rows[s.id][0]+' '+names[s.id]),recommended,
        el('small',{},'5 questions · Untimed · '+SmartStars.quote(s.id,s.target,5).split(' · ')[0]+' estimated')),
      el('div',{},button('Let’s practice →',lessonPath(s)),Activities.btn('Choose another',()=>{
        const heading=skills.querySelector('h2');
        heading.focus({preventScroll:true});skills.scrollIntoView({block:'start'});
      },'coach-secondary')));
    function step(id,label,detail,path){
      const content=[el('strong',{},label),el('span',{},detail)];
      if(done.includes(id))content.push(el('small',{},'✓ Done today'));
      if(path)content.push(el('b',{'aria-hidden':'true'},'→'));
      return path?el('button',{class:'step56',onclick:()=>navigate(path)},...content):el('div',{class:'step56'},...content);
    }
    const goals=badges(),earned=goals.filter(g=>g.count===g.goal).length;
    const awards=el('details',{class:'fold56 awards56'},
      el('summary',{},'🏆 Learning achievements · '+earned+' / '+goals.length),
      advancedPanel('My badges',goals));
    $('#learningPlan').replaceChildren(subjectBackBar('My learning plan'),
      ...(warning?[el('p',{role:'alert'},warning)]:[]),intro,hero,
      el('div',{class:'steps56'},
        step('practice','Practice a skill',names[s.id]+' · Level '+s.target,lessonPath(s)),
        step('review','Review mistakes',n?Math.min(n,5)+' to try · '+n+' saved':'All caught up!',n?'learn/review':null),
        step('mix','Mixed challenge','6 questions · ⭐ '+mixStars,'learn/mix')),
      ...(n?[notebook()]:[]),skills,awards);
    show('learningPlan');focusHeading();
  }
  function steps(p) {
    if(p.method)return [p.hint,p.method,'Answer · '+MathLab.format(p)];
    if(p.type==='route')return ['Start at the bottom left.',...p.solution.map(CodingLab.block),p.explanation];
    if(['chart','order','counter','search','ai','bug','pattern'].includes(p.type))return [p.context,...p.hints,p.explanation];
    if (p.type==='robot') {
      const dirs={E:'east',N:'north',W:'west',S:'south'};
      return ['Start at the bottom left.',...p.solution.map(([d,n])=>'Move '+n+' '+(n===1?'square':'squares')+' '+dirs[d]+'.'),'Check that you reach the star without touching a wall.'];
    }
    if (p.type==='sorting') return [...p.items.map(item=>item.name+' · '+([2,4].includes(p.level)?
      item.measurements.slice().reverse().join(' − '):item.measurements.join(' + '))+' = '+item.score),p.explanation];
    if (p.type==='bits') return ['Read the switches from left to right as '+(p.weights||[8,4,2,1]).join(', ')+'.',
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
    if (isMath(id)) return makeRound(id,level,count).map(p=>mathItem(p,level));
    return CodingSubject.selectTasks(id,level,count).map(codeItem);
  }
  function build(path) {
    if (path.startsWith('learn/review')) {
      const id=path.split('/')[2];
      return data.queue.filter(q=>!id || q.skill===id).slice(0,5);
    }
    if (path==='learn/mix') {
      const lists=groups.map(rank);
      return [0,1,2].flatMap(i=>lists.map(list=>generate(list[i].id,SmartStars.targetFor(list[i].id),1)[0]));
    }
    const [, ,id,l]=path.split('/');
    return generate(id,Number(l),5);
  }
  function open(path) {
    if (!title(path)) { dashboard(); return; }
    const items=build(path).map(q=>({...q}));
    if (!items.length) { history.replaceState(null,'','#learn'); dashboard(); return; }
    for(const q of items) q.reward=SmartStars.plan(q.skill,q.level);
    session={path,items,bonusBefore:Rewards.bonus,index:0,done:0,solo:0,stars:0};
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
      observe(q,reason,answer,run.path.startsWith('learn/review'));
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
      const earned=run.path.startsWith('learn/review') ? 0 :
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
      const input=el('input',{id:'coachAnswer',type:'text',inputmode:p.hundredths?'decimal':'numeric',maxlength:p.hundredths?9:6,autocomplete:'off',
        'aria-label':p.fractionTokens?'Missing numerator':'Your answer'});
      const submit=el('button',{class:'coach-action',type:'submit'},'Check');
      const form=el('form',{onsubmit:event=>{
        event.preventDefault();
        if (!active()) return;
        const value=MathLab.parse(p,input.value);
        if (value===null) {feedback.textContent=p.hundredths?'Enter a decimal with up to two places.':'Enter a whole number.';input.focus();return;}

        if (value!==p.ans) {
          record('retry',value);
          feedback.textContent='Try again. '+p.hint;
          input.select();SND.bad();return;
        }
        record('solo');input.readOnly=true;submit.disabled=true;
        solved();
      }},input,submit);
      surface.append(el('h2',{},p.text));
      const model=MathLab.model(p,n=>{if(active()&&!input.readOnly){input.value=n;submit.click();}});if(model)surface.append(model);
      if (p.visual) surface.append(el('div',{class:'fraction-strip',style:'grid-template-columns:repeat('+p.visual.denominator+',1fr)',
        role:'img','aria-label':p.visual.shaded+' of '+p.visual.denominator+' parts shaded'},
        ...Array.from({length:p.visual.denominator},(_,i)=>el('span',{class:i<p.visual.shaded?'shaded':''}))));
      surface.append(form,feedback,el('div',{class:'row'},hint,next),help);
      if (Number.isSafeInteger(q.answer)) surface.append(el('small',{},'Your previous answer was '+MathLab.format(p,q.answer)+'.'));
    }
    show('learningPlan');focusHeading();
  }
  function finishLesson(run) {
    const kind=run.path.startsWith('learn/review')?'review':run.path==='learn/mix'?'mix':'practice';
    if (!daily().includes(kind)) data.finished.push(kind);
    if(kind!=='review') complete(run.items.map(q=>q.reward),run.solo,kind==='mix');
    persist();session=null;updateHeader();
    const skills=[...new Set(run.items.map(q=>q.skill))];
    const panel=el('section',{class:'coach-result'},
      el('h1',{},'Practice complete!'),SmartStars.bonusLine(run.bonusBefore),SmartStars.cheer(run.items.map(q=>q.reward),run.solo,kind==='review'),
      el('p',{},run.solo+' of '+run.done+' solved independently'+(kind==='review'?'':' · +'+run.stars+' ⭐')),
      el('p',{},data.queue.length?data.queue.length+' saved for review.':'All caught up on review.'),
      el('div',{class:'row'},button('My learning plan','learn'),data.queue.length?reviewLink():null,button('Home','subjects','coach-secondary')));
    $('#learningPlan').replaceChildren(panel,el('h2',{},'What to try next'),
      el('div',{class:'coach-grid'},...skills.map(skillCard)));
    show('learningPlan');focusHeading();SND.win();confetti();
  }
  return {names,categories,rank,solvedItem,testReview,complete,badges,mastery,milestones,testMastery,open,title,shortcut,link,reviewLink,explanation,stats,
    stop(){session=null;},get session(){return session;},get pending(){return data.queue.length;},
    math(p,l,correct,value,reason='retry'){observe({...mathItem(p,l),reward:p.reward},correct?'solo':reason,value);},
    coding(task,reason,reward){observe({...codeItem(task),reward},reason);}
  };
})();
