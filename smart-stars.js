'use strict';
// Plan a rate once at round start. Count solved items (including partial
// rounds) in the subject save that also owns the corresponding earnings.
const SmartStars = (() => {
  const factors=[100,75,50,25,10];
  const stateFor=id=>Object.hasOwn(CodingSubject.activities,id)?CodingSubject.state:S;
  const key=(id,level)=>id+'-'+level;
  const size=id=>Object.hasOwn(CodingSubject.activities,id)?6:10;
  function plan(id,level) {
    const record=Coach.mastery(id);
    const target=Math.min(4,1+Math.max(0,...record));
    const gap=target-level;
    return {id,level,target,easy:gap>0 && record.includes(level),
      rate:gap>=2?20:gap===1?50:gap===0?100:150};
  }
  function counters(state,k) {
    const saved=state.smartStars?.[k];
    return {easy:Number.isSafeInteger(saved?.easy)&&saved.easy>=0?saved.easy:0,
      carry:Number.isInteger(saved?.carry)&&saved.carry>=0&&saved.carry<100? saved.carry:0};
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
    const label=p.easy?'Mastered':level===p.target?'Recommended':level>p.target?'Challenge':'Warm-up';
    return (stars?'⭐ '+stars:'⭐ Build credit')+' · '+label;
  }
  function credit(p,count=1,independent=count) {
    const state=stateFor(p.id), k=key(p.id,p.level);
    const c=counters(state,k);
    const earned=calculate(p,c,count,independent);
    (state.smartStars ||= {})[k]=c;
    state.stars+=earned;
    state.petEarned+=earned;
    state.lastPractice=Coach.names[p.id]+' · L'+p.level+' · '+(p.easy?'Mastered practice':p.rate>100?'Challenge':p.rate===100?'Recommended':'Warm-up');
    return earned;
  }
  function test(id,level,blocks) {
    if(!AppStore.sandbox) throw Error('Sandbox only');
    Coach.testMastery(id,level);
    const state=stateFor(id);
    (state.smartStars ||= {})[key(id,level)]={easy:blocks*size(id),carry:0};
    if(state===S) save(); else CodingSubject.save();
  }
  return {plan,quote,credit,preview,test};
})();
