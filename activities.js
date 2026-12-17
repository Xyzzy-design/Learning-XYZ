'use strict';
// A small preferences record shares the same backup and sandbox boundaries as learning data.
const Activities=(()=>{
  const key='learningPlayground.activities.v1';
  const names=['Beginner','Explorer','Champion','Wizard'];
  const rows={
    add:['➕','Arithmetic','3344','Combine quantities. Add the ones first and carry complete tens.','38 + 25 gives 13 ones and 5 tens. Trade ten ones for a ten to get 63.'],
    sub:['➖','Arithmetic','3344','Find the difference. Regroup a ten into ten ones when needed.','42 − 18 becomes 3 tens and 12 ones minus 1 ten and 8 ones. That leaves 24.'],
    mul:['✖️','Arithmetic','3445','Multiply equal groups or find a missing factor by dividing.','14 × 12 = 140 + 28 = 168.'],
    div:['➗','Arithmetic','3345','Split a number into equal groups. R means remainder. Fill in only the missing value. Divide step by step lets you practice each digit with help.','72 ÷ ? = 9. Divide 72 by 9 to find the missing 8.'],
    frac:['🥧','Fractions','3455','Enter the missing numerator. For sums, first express both fractions in the same size parts.','1/2 + 1/4 = 2/4 + 1/4 = 3/4. Enter 3 when the bottom number is 4.'],
    mix:['🎯','Challenges','3345','Watch for a missing starting number or remainder. Solve five problems from each of the four operations to uncover a picture.','18 ÷ 3 = 6, but 18 − 3 = 15. Look at the sign before you start.'],
    ...MathLab.rows,
    jig:['🧩','Challenges','3345','Fill white squares with digits 1–9. Every run of two or more digits across or down uses a number from the bank exactly once. Press Check to test the board.','If a row starts with 3 and the only possible two-digit number is 37, its next digit must be 7.'],
    tables:['🔢','Arithmetic','3','Explore multiplication facts. Read along a row and down a column to their meeting point.','Row 4 meets column 6 at 24. Try swapping them.'],
    ...CodingLab.rows,
    robot:['🤖','Programming','3345','Program the robot to reach the star. Add directions and use Step or Run. Put repeated commands between Repeat and End repeat. The sensor goes east if clear, otherwise north. Check for gems after you move. Remove a wrong block with ×.','East twice moves two spaces right. North moves up one square.'],
    patterns:['🔷','Programming','3345','Find the repeated steps or test the rule. Predict what happens next before choosing an answer.','Repeat clap, hop twice gives clap, hop, clap, hop.'],
    algorithms:['⚙️','Programming','3345','Read each instruction in order. Compare the result with the goal and choose the step or rule that works.','To score a quiz, ask the question, check the answer, then award points.'],
    bits:['💡','Data','3445','Turn on lights so their values add up to the target. Turn a light off to remove its value.','For 13, switch on 8, 4 and 1. Leave 2 off.'],
    sorting:['📊','Data','3445','Read the table and calculate the requested value for each player. Tap each player in order, following the tie rule. Use Undo to correct a pick, then Check order.','Going from 7 to 12 is an increase of 5. The total of the two numbers is 19.'],
    digital:['🛡️','Digital life','3345','Read the situation. Choose the action that protects privacy, respects people or checks a claim.','If a game asks for your school address, stop and ask a trusted adult.'],
    cipher:['🔐','Digital life','3445','Shift every letter the same distance. Wrap around after Z. Reverse the shift to decode. Use this for puzzles only.','With a forward shift of one, ZOO becomes APP.']
  };
  const extra={
    add:['Sums to 20','Sums to 100','Three digits with regrouping','Four digits with carries'],
    sub:['Within 20','Within 100','Three digits with regrouping','Four digits with trades'],
    mul:['Facts through 5','Multiply by one digit','Two-digit factors','Three digits by two digits'],
    div:['Divide by 1–5','Divide by 2–10','One-digit divisors and remainders','Two-digit divisors and remainders'],
    frac:['Count shaded parts','Equivalent fractions, sums and differences','Related denominators','Unlike denominators'],
    mix:['Small numbers','Basic facts','Three digits and missing values','Multi-digit calculations'],
    ...CodingLab.levels,
    robot:['Plan short routes','Repeat a group of moves','Navigate with a sensor','Count gems with a variable'],
    patterns:['Follow a sequence','Find a wrong step','Predict a rule','Test different inputs'],
    algorithms:['Order everyday steps','Repair step order','Apply a condition','Compare solutions'],
    digital:['Protect personal information','Explore devices and information','Check claims and examples','Evaluate sources and privacy'],
    sorting:['Compare totals','Rank increases','Total three scores','Break ties alphabetically'],
    cipher:['Shift a letter','Shift a word','Use larger shifts','Wrap around the alphabet'],
    bits:['Light up four bits','Combine four bits','Use five switches','Use six switches'],
    ...MathLab.levels,
    jig:['5 × 5','6 × 6','7 × 7','8 × 8']
  };
  const group=id=>!Object.hasOwn(CodingSubject.activities,id)?'math':'coding';
  const graded=id=>!['jig','tables'].includes(id);
  const title=id=>activityName(group(id)+'/'+id);
  const grade=(id,l)=>'Grade '+rows[id][2][l-1];
  const valid=l=>Number.isInteger(l)&&l>=1&&l<=4;
  function read(){
    try {const v=JSON.parse(AppStore.getItem(key));if(v && typeof v==='object'&&!Array.isArray(v))return v;}catch{}
    return {};
  }
  function put(k,v){
    try {AppStore.setItem(key,JSON.stringify({...read(),[k]:v}));}
    catch {alert('This preference could not be saved. Check device storage.');}
  }
  function level(id){
    const l=read()['level-'+id];
    return valid(l)?l:group(id)==='math'?S.level:CodingSubject.state.level;
  }
  function remember(id,l){
    if(valid(l)&&Object.hasOwn(rows,id)) put('level-'+id,l);
  }
  function mastery(id){return Object.hasOwn(Coach.names,id)?Coach.mastery(id):[];}
  const btn=(label,fn,c='')=>el('button',{class:c,onclick:fn},label);
  function dialog(label){
    const d=el('dialog',{class:'guide51','aria-label':label,onclose:()=>d.remove()});
    document.body.append(d);return d;
  }
  const launch=id=>navigate(group(id)+'/'+id+(group(id)==='coding'?'/play':''));
  // Reward tiers and adaptive recommendations are different. Show only the estimated amount here.
  function estimate(id,l){
    const amount=SmartStars.quote(id,l).split(' · ')[0];
    return /[0-9]/.test(amount)?amount+' est. per round':amount;
  }
  function choose(id){
    if(!graded(id))return launch(id);
    const d=dialog(title(id)),target=Coach.names[id]?Coach.stats(id).target:level(id);
    const start=l=>{remember(id,l);d.close();launch(id);};
    d.append(el('div',{class:'head51'},el('h2',{},rows[id][0]+' '+title(id)),btn('Close',()=>d.close())),
      el('p',{},'Grades are a guide. Choose any challenge.'),
      ...names.map((name,i)=>{
        const l=i+1,b=btn('',()=>start(l),'pick51');
        b.setAttribute('aria-pressed',String(l===level(id)));
        b.append(el('strong',{},'Level '+l+' · '+name),el('small',{},grade(id,l)+(mastery(id).includes(l)?' · ✓ Mastered':'')+(target===l&&Coach.names[id]?' · Coach pick':'')),
          el('span',{},extra[id][i]),el('small',{},estimate(id,l)));
        return b;
      }),el('div',{class:'head51'},btn('How to play',()=>{d.close();Guide.open(id);}),btn('Continue · Level '+level(id),()=>start(level(id)),'go51')));
    d.append(btn('🌟 Level 4 enrichment',()=>{d.close();Guide.open(id,true);}));
    d.showModal();
  }
  const views={};
  function hub(subject,root){
    const math=subject==='math',ids=Object.keys(rows).filter(id=>group(id)===subject);
    const view=views[subject]??={tab:'For you',grade:''};
    const box=el('div',{class:'activity-hub shelf51 '+(math?'math-hub':'coding-page')});
    root.replaceChildren(box);
    function paint(){
      const prefs=read(),fav=id=>prefs['fav-'+id]===true;
      const ranked=Coach.rank(ids.filter(id=>Coach.names[id]));
      const last=ids.includes(prefs[subject])?prefs[subject]:ranked[0].id;
      const l=level(last);
      const bar=el('div',{class:'bar'},el('h1',{},math?'Math':'Computer Science'));
      bar.append(btn('My plan',()=>navigate('learn')),btn('Records',()=>navigate(subject+'/trophies')));
      const hero=el('div',{class:'hero51'},el('div',{},el('small',{},prefs[subject]?'Continue learning':'Start here'),
        el('h2',{},rows[last][0]+' '+title(last)),el('span',{},graded(last)?'Level '+l+' · '+names[l-1]+' · '+grade(last,l):'Explore at your pace')),
        btn('Continue →',()=>launch(last),'go51'));
      const tabs=el('div',{class:'tabs51'});
      for(const t of ['For you','All','Favorites',...new Set(ids.map(i=>rows[i][1]))]){
        const b=btn(t,()=>{view.tab=t;view.grade='';paint();});
        b.setAttribute('aria-pressed',String(t===view.tab));tabs.append(b);
      }
      const filter=el('select',{'aria-label':'Filter by grade',onchange:e=>{
        view.grade=e.target.value;if(view.tab==='For you')view.tab='All';paint();
      }},...['','3','4','5','Enrichment'].map(g=>el('option',{value:g},g==='Enrichment'?g:g?'Grade '+g:'All grades')));
      filter.value=view.grade;tabs.append(filter);
      box.replaceChildren(bar,hero,tabs);
      if(!math)box.append(el('div',{class:'tools54 create54'},el('strong',{},'Create'),
        btn('🎨 Pixel Studio',()=>Studio.open('pixel')),btn('🧱 Code Playground',()=>Studio.open('code')),btn('📁 My Projects',()=>Studio.open())));
      function section(label,list){
        const grid=el('div',{class:'cards51'});
        box.append(el('h2',{},label),grid);
        if(!list.length)box.append(el('p',{},view.grade?'Try another grade or choose All grades.':'Tap a heart on any activity to keep it here.'));
        for(const id of list){
          const [icon,,grades]=rows[id],m=mastery(id),n=level(id);
          const heart=btn(fav(id)?'♥':'♡',()=>{put('fav-'+id,!fav(id));paint();},'heart51');
          heart.setAttribute('aria-label','Favorite '+title(id));heart.setAttribute('aria-pressed',String(fav(id)));
          const play=btn('',()=>view.grade==='Enrichment'?Guide.open(id,true):choose(id),'play51');
          play.append(el('span',{'aria-hidden':'true'},icon),el('strong',{},title(id)),
            el('small',{},graded(id)?'Level '+n+' · '+grade(id,n):id==='jig'?'Number puzzle':'Explore facts'));
          if(Coach.names[id])play.append(el('span',{class:'dots51','aria-label':'Mastered levels '+(m.join(', ')||'none')},
            ...names.map((_,i)=>el('i',{class:m.includes(i+1)?'done':''})),m.length===4?'🏆':null));
          if(graded(id)&&view.grade!=='Enrichment')play.append(el('small',{class:'star-rate'},estimate(id,n)));
          if(view.grade==='Enrichment')play.append(el('small',{},'🌟 Stretch question'));
          else if(view.grade && grades[n-1]!==view.grade&&graded(id))play.append(el('small',{},'Grade '+view.grade+' at L'+(grades.indexOf(view.grade)+1)));
          grid.append(el('article',{'data-id':id},play,heart));
        }
      }
      if(view.tab==='For you'){
        const pick=ranked[0];
        box.append(el('div',{class:'coach51'},el('strong',{},'🦉 '+title(pick.id)+' · Level '+pick.target),
          btn('Practice 5',()=>navigate('learn/skill/'+pick.id+'/'+pick.target)),Coach.pending?Coach.reviewLink():null));
        section('Try next',ranked.filter(s=>s.id!==last).slice(0,3).map(s=>s.id));
        if(ids.some(fav))section('Your favorites',ids.filter(fav).slice(0,6));
        box.append(btn('Browse all activities',()=>{view.tab='All';paint();},'go51'));
      }else section(view.tab,ids.filter(id=>(view.tab==='All'||view.tab==='Favorites'&&fav(id)||rows[id][1]===view.tab)&&(view.grade==='Enrichment'?graded(id):rows[id][2].includes(view.grade))));
      if(!math)box.append(el('small',{},CodingSubject.state.stars+' Computer Science stars earned · '+Object.values(CodingSubject.state.done).reduce((sum,v)=>sum+v,0)+' rounds completed'));
    }
    paint();
  }
  return {rows,group,grade,title,level,remember,read,put,dialog,btn,hub};
})();
