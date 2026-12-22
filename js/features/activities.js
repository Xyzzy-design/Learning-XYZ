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
    add:['Add to 20','Add to 100','Regroup to add three digits','Add four-digit numbers'],
    sub:['Subtract within 20','Subtract within 100','Regroup to subtract three digits','Subtract four-digit numbers'],
    mul:['Facts through 5','Multiply by one digit','Two-digit factors','Three digits by two digits'],
    div:['Divide by 1–5','Divide by 2–10','One-digit divisors and remainders','Two-digit divisors and remainders'],
    frac:['Count shaded parts','Equivalent fractions, sums and differences','Work with related denominators','Find a common denominator'],
    mix:['Try all four operations','Mix basic math facts','Find missing values','Solve multi-digit problems'],
    ...CodingLab.levels,
    robot:['Plan short routes','Repeat a group of moves','Navigate with a sensor','Count gems with a variable'],
    patterns:['Follow a sequence','Find a wrong step','Predict a rule','Test different inputs'],
    algorithms:['Order everyday steps','Repair step order','Apply a condition','Compare solutions'],
    digital:['Protect personal information','Explore devices and information','Check claims and examples','Evaluate sources and privacy'],
    sorting:['Compare totals','Rank increases','Total three scores','Break ties alphabetically'],
    cipher:['Shift a letter','Shift a word','Use larger shifts','Wrap around the alphabet'],
    bits:['Make numbers with four lights','Combine four bits','Build five-bit numbers','Build six-bit numbers'],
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
  // A missing setting in an older backup means the original visible guidance.
  function initializePreferences(){
    try{
      for(let i=0;i<AppStore.length;i++){
        if(/^(learningPlayground|mathPlayground)\./.test(AppStore.key(i)))return;
      }
      AppStore.setItem(key,JSON.stringify({showGrades:false}));
    }catch{ /* Storage may be disabled. Keep the original display. */ }
  }
  function update(changes){
    try{AppStore.setItem(key,JSON.stringify({...read(),...changes}));return true;}
    catch{alert('This preference could not be saved. Check device storage.');return false;}
  }
  function put(k,v){return update({[k]:v});}
  const showGrades=()=>read().showGrades!==false;
  function labeled(node,id,l,before,after=''){
    const refresh=()=>{node.textContent=before+(showGrades()?' · '+grade(id,l):'')+after;};
    refresh();
    node.dataset.guidance='';node.addEventListener('guidancechange',refresh);
    return node;
  }
  function preferences(){
    const control=btn('',()=>{
      if(put('showGrades',!showGrades())){
        sync();
        document.querySelectorAll('[data-guidance]').forEach(node=>node.dispatchEvent(new Event('guidancechange')));
      }
    },'switch55');
    function sync(){
      const on=showGrades();
      control.setAttribute('aria-checked',String(on));
      control.replaceChildren('Show grade-level guidance',el('span',{'aria-hidden':'true'},on?'On':'Off'));
    }
    control.setAttribute('role','switch');control.setAttribute('aria-describedby','gradeNote55');sync();
    return el('section',{class:'prefs55'},el('h3',{},'Learning preferences'),control,
      el('small',{id:'gradeNote55'},'Show suggested grades and filters in Math and Computer Science. Schools may teach skills at different times. All levels stay open.'));
  }
  function favorite(id,changed=()=>{}){
    const button=btn('',()=>{
      const next=read()['fav-'+id]!==true;
      if(!put('fav-'+id,next))return;
      sync();changed();
      status.textContent=next?'Added to Favorites':'Removed from Favorites';
      clearTimeout(timer);timer=setTimeout(()=>{status.textContent='';},1800);
    },'fav55');
    let timer;
    const status=el('span',{role:'status',class:'notice55'});
    function sync(){
      const on=read()['fav-'+id]===true;
      button.setAttribute('aria-pressed',String(on));
      button.setAttribute('aria-label','Favorite '+title(id));
      button.replaceChildren(el('span',{'aria-hidden':'true'},on?'♥':'♡'),on?' Favorited':' Favorite');
    }
    sync();
    return el('span',{class:'favwrap55'},button,status);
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
  function choose(id,changed){
    if(!graded(id))return launch(id);
    const d=dialog(title(id)),stats=Coach.names[id]?Coach.stats(id):null;
    const start=l=>{remember(id,l);d.close();launch(id);};
    d.append(el('div',{class:'head51'},el('h2',{},rows[id][0]+' '+title(id)),favorite(id,changed),btn('Close',()=>d.close())),
      el('p',{},showGrades()?'Grades are approximate. Choose any level.':'Choose any level. You can change it as you learn.'),
      ...names.map((name,i)=>{
        const l=i+1,b=btn('',()=>start(l),'pick51');
        b.setAttribute('aria-pressed',String(l===level(id)));
        const notes=[];
        if(showGrades())notes.push(grade(id,l));
        if(mastery(id).includes(l))notes.push('✓ Mastered');
        if(stats?.target===l)notes.push(stats.status==='Needs practice'?'Recommended practice':stats.status==='Mastered'&&l>stats.level?'Ready for a challenge':'Recommended for you');
        b.append(el('strong',{},'Level '+l+' · '+name),el('span',{},extra[id][i]),
          notes.length?el('small',{class:'note55'},notes.join(' · ')):null,el('small',{},estimate(id,l)));
        return b;
      }),el('div',{class:'head51'},btn('How to play',()=>{d.close();Guide.open(id);}),btn('Continue · Level '+level(id),()=>start(level(id)),'go51')));
    d.append(el('div',{class:'head51'},Guide.hasTutorial(id)?btn('Show me how',()=>{d.close();Guide.open(id,false,true);}):null,btn('🌟 Level 4 enrichment',()=>{d.close();Guide.open(id,true);})));
    d.showModal();
  }
  const views={};
  function hub(subject,root){
    const math=subject==='math',ids=Object.keys(rows).filter(id=>group(id)===subject);
    const view=views[subject]??={tab:'For you',grade:''};
    const box=el('div',{class:'activity-hub shelf51 '+(math?'math-hub':'coding-page')});
    root.replaceChildren(box);
    const removed=new Set();
    let editing=false;
    function resetEdit(){editing=false;removed.clear();}
    box.dataset.guidance='';
    box.addEventListener('guidancechange',()=>{view.grade='';resetEdit();paint();});
    function paint(){
      const prefs=read(),fav=id=>prefs['fav-'+id]===true;
      const guidance=prefs.showGrades!==false;
      if(!guidance&&view.grade!=='Enrichment')view.grade='';
      const ranked=Coach.rank(ids.filter(id=>Coach.names[id]));
      const last=ids.includes(prefs[subject])?prefs[subject]:ranked[0].id;
      const l=level(last);
      const bar=el('div',{class:'bar'},el('h1',{},math?'Math':'Computer Science'));
      bar.append(btn('My plan',()=>navigate('learn')),btn('Records',()=>navigate(subject+'/trophies')));
      const hero=el('div',{class:'hero51'},el('div',{},el('small',{},prefs[subject]?'Continue learning':'Start here'),
        el('h2',{},rows[last][0]+' '+title(last)),el('span',{},graded(last)?'Level '+l+' · '+names[l-1]+(guidance?' · '+grade(last,l):''):'Explore at your pace')),
        btn('Continue →',()=>launch(last),'go51'));
      const tabs=el('div',{class:'tabs51'});
      for(const t of ['For you','All','Favorites',...new Set(ids.map(i=>rows[i][1]))]){
        const b=btn(t,()=>{resetEdit();view.tab=t;view.grade='';paint();});
        b.setAttribute('aria-pressed',String(t===view.tab));tabs.append(b);
      }
      const filter=el('select',{'aria-label':'Filter by grade',onchange:e=>{
        resetEdit();view.grade=e.target.value;if(view.tab==='For you')view.tab='All';paint();
      }},...['','3','4','5','Enrichment'].map(g=>el('option',{value:g},g==='Enrichment'?g:g?'Grade '+g:'All grades')));
      filter.value=view.grade;
      if(guidance)tabs.append(filter);
      else{
        const stretch=btn('🌟 Enrichment',()=>{
          resetEdit();view.grade=view.grade?'':'Enrichment';if(view.tab==='For you')view.tab='All';paint();
        });
        stretch.setAttribute('aria-pressed',String(view.grade==='Enrichment'));tabs.append(stretch);
      }
      box.replaceChildren(bar,hero,tabs);
      if(!math)box.append(el('div',{class:'tools54 create54'},el('strong',{},'Create'),
        btn('🎨 Pixel Studio',()=>Studio.open('pixel')),btn('🧱 Code Playground',()=>Studio.open('code')),btn('📁 My Projects',()=>Studio.open())));
      function section(label,list){
        const grid=el('div',{class:'cards51'});
        const heading=el('div',{class:'head51'},el('h2',{},label));
        box.append(heading,grid);
        const managing=view.tab==='Favorites';
        if(managing&&list.length){
          if(editing){
            const done=btn('Done',()=>{
              if(removed.size&&!update(Object.fromEntries([...removed].map(id=>['fav-'+id,false]))))return;
              const count=removed.size;resetEdit();paint();
              if(count)box.querySelector('.feedback55').textContent='Removed '+count+' from Favorites.';
            },'go51');
            heading.append(btn('Cancel',()=>{resetEdit();paint();}),done);
            box.insertBefore(el('small',{},'Tap activities to remove them. Tap again to keep them.'),grid);
          }else heading.append(btn('Edit Favorites',()=>{editing=true;paint();}));
        }
        const feedback=el('span',{class:'feedback55',role:'status'},editing?'0 selected for removal':'');
        if(managing)box.insertBefore(feedback,grid);
        if(!list.length)grid.append(el('p',{class:'empty55'},view.grade?'No matches. Clear the filter to see more activities.':
          'Open an activity and tap ♡ Favorite to keep it here.'));
        for(const id of list){
          const [icon,,grades]=rows[id],m=mastery(id);
          const n=view.grade&&view.grade!=='Enrichment'?grades.indexOf(view.grade)+1:level(id);
          const play=btn('',()=>{
            if(editing){
              if(removed.has(id))removed.delete(id);else removed.add(id);
              play.setAttribute('aria-pressed',String(removed.has(id)));
              flag.textContent=removed.has(id)?'✓ Remove':'Keep';
              feedback.textContent=removed.size+' selected for removal';
            }else if(view.grade==='Enrichment')Guide.open(id,true);
            else choose(id,paint);
          },'play51');
          const flag=el('small',{class:'mark55'},'Keep');
          const skill=graded(id)?extra[id][n-1]:id==='jig'?'Fill a number puzzle':'Explore multiplication facts';
          play.append(el('span',{'aria-hidden':'true'},icon),el('strong',{},title(id)),
            el('small',{},view.grade==='Enrichment'?'🌟 Stretch question':skill));
          if(editing){
            play.classList.add('editing55');play.setAttribute('aria-pressed','false');
            play.setAttribute('aria-label','Remove '+title(id)+' from Favorites');play.append(flag);
          }else{
            if(Coach.names[id])play.append(el('span',{class:'dots51','aria-label':'Mastered levels '+(m.join(', ')||'none')},
              ...names.map((_,i)=>el('i',{class:m.includes(i+1)?'done':''})),m.length===4?'🏆':null));
            if(view.grade&&view.grade!=='Enrichment'&&graded(id))play.append(el('small',{},'Grade '+view.grade+' · Level '+n));
          }
          grid.append(el('article',{'data-id':id},play));
        }
      }
      if(view.tab==='For you'){
        const pick=ranked[0];
        box.append(el('div',{class:'coach51'},el('strong',{},'🦉 '+(pick.pending?'Review next':pick.status==='New'?'New skill':pick.status==='Needs practice'?'Needs practice':'Recommended')+' · '+title(pick.id)+' · Level '+pick.target),
          btn('Practice 5',()=>navigate('learn/skill/'+pick.id+'/'+pick.target)),Coach.pending?Coach.reviewLink():null));
        section('Try next',ranked.filter(s=>s.id!==last).slice(0,3).map(s=>s.id));
        if(ids.some(fav))section('Your favorites',ids.filter(fav).slice(0,6));
        box.append(btn('Browse all activities',()=>{view.tab='All';paint();},'go51'));
      }else section(view.tab,ids.filter(id=>(view.tab==='All'||view.tab==='Favorites'&&fav(id)||rows[id][1]===view.tab)&&(view.grade==='Enrichment'?graded(id):rows[id][2].includes(view.grade))));
      if(!math)box.append(el('small',{},CodingSubject.state.stars+' Computer Science stars earned · '+Object.values(CodingSubject.state.done).reduce((sum,v)=>sum+v,0)+' rounds completed'));
    }
    paint();
  }
  return {objective:(id,l)=>extra[id][l-1],initializePreferences,showGrades,preferences,labeled,favorite,rows,group,grade,title,level,remember,read,put,dialog,btn,hub};
})();
