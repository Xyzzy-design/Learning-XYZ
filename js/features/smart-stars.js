'use strict';
// Plan a rate once at round start. Count solved items (including partial
// rounds) in the subject save that also owns the corresponding earnings.
const SmartStars = (() => {
  const factors=[100,75,50,25,10];
  const stateFor=id=>Object.hasOwn(CodingSubject.activities,id)?CodingSubject.state:S;
  const key=(id,level)=>id+'-'+level;
  const size=id=>Object.hasOwn(CodingSubject.activities,id)?6:10;
  const targetFor=id=>Math.min(4,1+Math.max(0,...Coach.mastery(id)));
  function plan(id,level) {
    const record=Coach.mastery(id);
    const target=targetFor(id);
    const gap=target-level;
    return {id,level,target,mastered:record.includes(level),easy:gap>0 && record.includes(level),
      rate:gap>=2?20:gap===1?50:gap===0?100:150};
  }
  function counters(state,k) {
    const saved=state.smartStars?.[k];
    return {easy:Number.isSafeInteger(saved?.easy)&&saved.easy>=0?saved.easy:0,
      carry:Number.isFinite(saved?.carry)&&saved.carry>=0&&saved.carry<100? saved.carry:0};
  }
  // Hundredths are carried forward. Never round each answer up or discard
  // partial credit when a learner changes activities or closes the tab.
  function calculate(p,c,count,independent=count) {
    let units=c.carry;
    for(let i=0;i<count;i++) {
      const factor=p.easy?factors[Math.min(4,Math.floor(c.easy++/size(p.id)))]:100;
      const rate=i<independent?p.rate:Math.min(100,p.rate);
      units+=rate*factor/100;
    }
    c.carry=units%100;
    return Math.floor(units/100);
  }
  function preview(p,count=size(p.id)) {
    return calculate(p,counters(stateFor(p.id),key(p.id,p.level)),count);
  }
  function quote(id,level,count=size(id)) {
    if(id==='mix') {
      const total=['add','sub','mul','div'].reduce((n,skill)=>n+preview(plan(skill,level),5),0);
      return '⭐ '+total+' · Mixed skills';
    }
    const p=plan(id,level), stars=preview(p,count);
    const label=p.mastered && !p.easy?'Mastered · Recommended':p.easy?'Mastered':level===p.target?'Recommended':level>p.target?'Challenge':'Warm-up';
    return (stars?'⭐ '+stars:'⭐ Build credit')+' · '+label;
  }
  function credit(p,count=1,independent=count) {
    if(p.duplicate || p.paid) return 0;
    p.paid=true;
    Coach.solvedItem(p);
    const state=stateFor(p.id), k=key(p.id,p.level);
    const c=counters(state,k);
    const start=c.easy;
    const earned=calculate(p,c,count,independent);
    const factor=n=>factors[Math.min(4,Math.floor(n/size(p.id)))];
    const adjustment=p.easy?' × '+factor(start)+'%'+(factor(start)!==factor(c.easy-1)?' → '+factor(c.easy-1)+'%':''):'';
    (state.smartStars ||= {})[k]=c;
    state.stars+=earned;
    state.petEarned+=earned;
    state.lastPractice=Coach.names[p.id]+' · L'+p.level+' · '+(p.easy?'Mastered practice':p.rate>100?'Challenge':p.rate===100?'Recommended':'Warm-up')+' · '+(independent<count && p.rate>100?10:p.rate/10)+' ⭐ per 10'+adjustment;
    return earned;
  }
  function test(id,level,blocks) {
    if(!AppStore.sandbox) throw Error('Sandbox only');
    Coach.testMastery(id,level);
    const state=stateFor(id);
    (state.smartStars ||= {})[key(id,level)]={easy:blocks*size(id),carry:0};
    if(state===S) save(); else CodingSubject.save();
  }
  function inspect(id,level) {
    const p=plan(id,level), c=counters(stateFor(id),key(id,level));
    const percent=p.easy?factors[Math.min(4,Math.floor(c.easy/size(id)))]:100;
    return 'Recommended L'+p.target+' · '+p.rate/10+' per 10 × '+percent+'% · '+c.carry/100+' saved · '+quote(id,level);
  }
  function bonusLine(before) {
    const earned=before===null?0:Rewards.bonus-before;
    return earned>0 ? el('p',{class:'award-news'},'🎁 +'+earned+' bonus stars · See My stars for details') : null;
  }
  function cheer(plans,solo,review=false) {
    const p=plans[0], next=plan(p.id,p.level).target;
    const message=plans.some(q=>q.newLevel)?'Wow! You mastered a new level!':
      solo<plans.length?'Mistakes help our brains grow. Let’s try again!':
      review?'You figured it out on your own!':
      p.easy && plans.every(q=>q.id===p.id) && next>p.level?'You’ve got this down! Ready for Level '+next+'?':
      'Great thinking! You solved it on your own!';
    return Humor.encourage(message);
  }
  return {inspect,bonusLine,targetFor,cheer,plan,quote,credit,preview,test};
})();
