'use strict';
// Stable exercise IDs let reviews recreate exactly the same board and dataset offline.
const CodingLab=(()=>{
  const catalog={
    bugs:['🐞','Bug Busters','Programming','3345',['Fix an instruction','Repair a loop','Check a condition','Debug a counter'],
      'Trace each line. Tap the line that needs repair and pick its replacement. Test your change against the goal.','If score starts at 2 and should end at 5, replace +2 with +3.'],
    variables:['📦','Variable Vault','Programming','3345',['Read a variable','Update a counter','Trace repeated changes','Use a decision'],
      'A variable is a named box for a value. Read the starting value, then step through the program. Set the dial to the final value and check it.','Start with 4 shells. Add 3 twice. The box now holds 10.'],
    computer:['🖥️','Computer Builder','Systems','3345',['Inputs and outputs','Memory and storage','Hardware and apps','Troubleshoot a system'],
      'Read the job and fill the slots in order. Pick a part for each job. Use Undo to remove the last part, then test the system.','To record a song and hear it, choose a microphone for input and speakers for output.'],
    internet:['🌐','Internet Adventure','Systems','3345',['Connect devices','Route a message','Reassemble packets','Find a working path'],
      'Select each stop or packet in sequence. Follow the arrows from the sender to the destination. Avoid broken links. Undo lets you change a stop.','For a picture request, your tablet sends a message through a router to a server. Numbered pieces can arrive out of order.'],
    ai:['🧠','AI Explorer','Data','3345',['Label examples','Train a classifier','Balance examples','Test and improve'],
      'Teach a tiny classifier with labeled examples. Tap examples to add or remove them. Train, inspect the predictions on new examples, and improve the training set. Everything runs on this device.','If a model only sees small fruit, it may guess poorly for larger fruit. Test both groups before trusting it.'],
    data:['📊','Data Science Lab','Data','3445',['Collect observations','Build a bar chart','Compare categories','Check the sample'],
      'Record each observation in the matching bar. Use + and − to correct your counts. Read the chart and answer the question.','For three stars and one moon, the star bar is two units taller.'],
    search:['🔎','Search & Sort Lab','Data','3445',['Scan in order','Compare and swap','Search the middle','Compare search costs'],
      'For a scan, open cards from the left. When sorting, tap two cards to swap them. For a sorted search, check the middle of the remaining range and discard the half that cannot contain the target.','To find 8 among 2, 4, 6, 8, 10, start at 6. Only the right half can contain 8.']
  };
  const map=fn=>Object.fromEntries(Object.entries(catalog).map(([key,r])=>[key,fn(r)]));
  const activities=map(([,title,,,levels])=>({title,description:levels.join(' · ')}));
  const rows=map(([icon,,category,grades,,how,example])=>[icon,category,grades,how,example]);
  const levels=map(r=>r[4]);
  const labels={N:'↑ North',E:'→ East',S:'↓ South',W:'← West',sense:'If east is clear → else ↑',collect:'If on gem, add 1 to count',end:'End repeat'};
  const block=k=>k.startsWith('x')?'Repeat '+k.slice(1)+' times':labels[k];
  const delta={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]};
  const cell=(x,y)=>y*4+x;
  function robot(level,i){
    const walls=[],gems=[],path=[12],solution=[];
    let x=0,y=3;
    function move(k){
      x+=delta[k][0];y+=delta[k][1];path.push(cell(x,y));
    }
    if(level===1){
      const dx=1+i%3,dy=1+Math.floor(i/3)%3;
      const moves=[...'E'.repeat(dx)+'N'.repeat(dy)];
      if(i%2)moves.reverse();
      moves.forEach(move);solution.push(...moves);
    }else if(level===2){
      const pair=i%2?['E','N']:['N','E'],times=i%3?2:3;
      for(let j=0;j<times;j++)pair.forEach(move);
      solution.push('x'+times,...pair,'end');
    }else{
      // Mix four-, five- and six-step paths within the 4 × 4 board.
      const length=4+i%3;
      const paths=Array.from({length:2**length},(_,v)=>v.toString(2).padStart(length,'0'))
        .filter(s=>Math.max(s.split('1').length-1,s.split('0').length-1)<=3);
      const route=paths[Math.floor(i/3)*(length===6?3:1)];
      for(const bit of route){
        if(bit==='1'&&x<3)walls.push(cell(x+1,y));
        move(bit==='1'?'N':'E');
        if(level===4&&path.length<=length&&(path.length+i)%3===0)gems.push(cell(x,y));
      }
      solution.push('x'+length,'sense',...(level===4?['collect']:[]),'end');
    }
    if(level<=2)for(let j=0;j<16;j++){
      const tile=(j*7+i)%16;
      if(!path.includes(tile)&&walls.length<2+i%4)walls.push(tile);
    }
    const prompt=['Reach the star with direction blocks.','Reach the star using a repeat loop.','Use a loop and the east sensor to reach the star.','Reach the star using a loop and sensor. Count every gem exactly once.'][level-1];
    return {type:'route',walls,gems,goal:path.at(-1),solution,prompt,
      context:'Start at the bottom left. ↑ is north. → is east. A wall or board edge blocks a move. '+(level>=2?'Put commands between Repeat and End repeat. ':'')+(level>=3?'The sensor moves east when clear, otherwise north. ':'')+(level===4?'Check for a gem after moving. Count starts at zero.':''),
      hints:['Trace the path one move at a time.','Try '+solution.map(block).join(' · ')],explanation:'The robot reached the star and followed the program rules.'};
  }
  function run(t,program){
    const frames=[],commands=[];
    let loop=-1,times=0,x=0,y=3,count=0,usedLoop=false,sensed=false;
    const collected=new Set(),fail=error=>({frames,error,ok:false});
    if(!program.length)return fail('Add a block first.');
    if(program.length>24)return fail('Use at most 24 blocks.');
    for(const [index,k] of program.entries()){
      if(/^x[2-6]$/.test(k)){
        if(loop!==-1)return fail('Close the first loop before starting another.');
        loop=commands.length;times=Number(k[1]);
      }else if(k==='end'){
        if(loop<0||commands.length===loop)return fail('Put commands between Repeat and End repeat.');
        const body=commands.slice(loop);
        for(let j=1;j<times;j++)commands.push(...body);
        usedLoop=true;loop=-1;
      }else if(Object.hasOwn(delta,k)||k==='sense'||k==='collect')commands.push({index,k});
      else return fail('Unknown block.');
    }
    if(loop!==-1)return fail('Add End repeat to close your loop.');
    for(const {index,k} of commands){
      if(k==='collect'){
        const tile=cell(x,y);
        if(t.gems.includes(tile)&&!collected.has(tile)){collected.add(tile);count++;}
      }else{
        let direction=k;
        if(k==='sense'){sensed=true;direction=x<3&&!t.walls.includes(cell(x+1,y))?'E':'N';}
        x+=delta[direction][0];y+=delta[direction][1];
        if(x<0||x>3||y<0||y>3||t.walls.includes(cell(x,y)))return fail('Block '+(index+1)+' hits a wall or edge. Change that move.');
      }
      frames.push({tile:cell(x,y),count,index,collected:[...collected]});
    }
    if(cell(x,y)!==t.goal)return fail('Try another route to the star.');
    if(t.level>=2&&!usedLoop)return fail('Use a repeat loop in this challenge.');
    if(t.level>=3&&!sensed)return fail('Use the east sensor in your program.');
    if(count!==t.gems.length)return fail('Check for gems after each move.');
    return {ok:true,frames};
  }
  function machine(start,ops){
    return ops.reduce((values,[kind,n])=>{
      const last=values.at(-1);
      values.push(kind==='double'?last*2:kind==='even'?(last%2===0?last+n:last):last+n);
      return values;
    },[start]);
  }
  const describe=([kind,n])=>kind==='even'?'If even, add '+n:kind==='double'?'Double the value':kind==='loop'?'Add 1, repeat '+n+' times':n<0?'Subtract '+(-n):'Add '+n;
  function counter(level,i,fix){
    const start=2+i%5,a=1+Math.floor(i/4),b=2+i%3;
    const ops=[['add',a],['add',b]];
    if(level===2)ops.push(['loop',b]);
    if(level===3)ops.push(['loop',2],['even',3]);
    if(level===4)ops.push(['double',0],['add',-b],['even',2]);
    const values=machine(start,ops),target=values.at(-1);
    const lines=ops.map(describe);
    const base={start,ops,values,target,context:'The variable points starts at '+start+'. Follow each instruction in order.',
      hints:['Write down the value after each change.','The correct values are '+values.join(' → ')+'.'],explanation:'Points change like this — '+values.join(' → ')+'.'};
    if(!fix)return {...base,type:'counter',prompt:'Trace the code. What is the final value of points?'};
    const bad=i%ops.length,broken=ops.map(op=>op.slice());
    const alternatives=Array.from({length:11},(_,n)=>['add',n])
      .map(op=>({op,error:Math.abs(machine(start,ops.map((v,j)=>j===bad?op:v)).at(-1)-target)}))
      .filter(x=>x.error>0).sort((a,b)=>a.error-b.error);
    broken[bad]=alternatives[0].op;
    const choices=[ops[bad],alternatives[1].op,alternatives[2].op];
    return {...base,type:'bug',bad,broken,choices,prompt:'Fix one instruction so points ends at '+target+'.',
      hints:['Look for the line that sends points far past the goal.','Repair line '+(bad+1)+' with “'+lines[bad]+'”.'],
      explanation:'Line '+(bad+1)+' should say “'+lines[bad]+'”. '+base.explanation};
  }
  const hardware=[
    [['record speech','Microphone'],['show pictures','Screen'],['play music','Speakers'],['type a note','Keyboard'],['take a photo','Camera']],
    [['run instructions','Processor'],['keep working data temporarily','RAM'],['keep files after shutdown','Storage drive'],['show the result','Screen'],['move a pointer','Mouse']],
    [['start the computer and manage apps','Operating system'],['visit a website','Browser'],['write a letter','Word processor'],['create an illustration','Drawing app'],['make a paper copy','Printer']],
    [['check a dark display','Check monitor power'],['fix muted audio','Unmute sound'],['restore an unplugged mouse','Reconnect mouse'],['free space on a full drive','Remove unneeded files with permission'],['recover from a frozen app','Restart the app']]
  ];
  function order(family,l,i){
    let order,context,prompt,extras=[];
    if(family==='computer'){
      const jobs=Array.from({length:l===1?2:3},(_,j)=>hardware[l-1][(i+j*(1+Math.floor(i/5)))%5]);
      order=jobs.map(j=>j[1]);extras=hardware[l-1].map(j=>j[1]).filter(item=>!order.includes(item));
      context=jobs.map(([job],n)=>(n+1)+'. '+job).join(' · ');prompt='Pick a match for each job in order.';
    }else if(family==='internet'){
      const sender=['Laptop','Tablet','Phone','Library PC'][i%4],dest=['Photo server','Map server','Music server'][Math.floor(i/4)];
      order=[sender,l===1?'Wi-Fi router':'Access point',...(l===1?[]:['Router']),dest];
      context=sender+' sends a request to the '+dest+'. '+(l===1?'Use the Wi-Fi router.':'An access point connects the device to the network. The router forwards requests to other networks.');
      prompt='Build the message path, starting with the sender.';
      if(l===3){
        const word=['MOON','STAR','TREE','FISH','BOAT','RAIN','SNOW','WIND','WAVE','BIRD','FROG','BEAR'][i];
        order=[...word].map((c,n)=>(n+1)+' · '+c);context='Packets arrived out of order. Sequence numbers tell the receiver how to put the message back together.';prompt='Reassemble the four packets in sequence.';
      }
      if(l===4){
        const good=i%2?'Green':'Blue',bad=i%2?'Blue':'Green';
        const blue=i%2?i+7:i+3,green=i%2?i+4:i+8;
        context=sender+' → Router → link → '+dest+'. Blue takes '+blue+' ms. Green takes '+green+' ms. Red is offline. Fewer milliseconds means less waiting.';
        order=[sender,'Router',good+' link',dest];extras=[bad+' link','Red link'];prompt='Send through the fastest working link.';
      }
    }else{
      const jobs=[
        ['Draw a square',['Pick a pen','Repeat 4 times','Move one side','Turn 90°','End repeat']],
        ['Collect points',['Set points to 0','Start a round','Catch a star','Add 1 to points','Show points']],
        ['Run a quiz',['Load a question','Ask the question','Read the answer','Check the answer','Show feedback']],
        ['Test a game',['Choose a goal','Plan steps','Build the game','Run a test','Fix the bug']]
      ];
      const [name,steps]=jobs[i%4];order=steps.slice(0,l+1);
      prompt='Put the first '+order.length+' instructions in order.';context=name+'. Start with “'+order[0]+'”.';
    }
    return {type:'order',order,extras,context,prompt,hints:['Start with the first job or sender.','First pick '+order[0]+'.'],explanation:order.join(' → ')};
  }
  // One-nearest-neighbor classifier with a single numeric feature. Earlier samples win ties.
  function predict(samples,value){
    if(!samples.length)return null;
    return samples.reduce((a,b)=>Math.abs(b.x-value)<Math.abs(a.x-value)?b:a).label;
  }
  function ai(level,i){
    const cut=6+i;
    const sample=x=>({x,label:x<cut?'Small':'Large'});
    const examples=[cut-5,cut-1,cut+1,cut+5].map(sample);
    const tests=(level<3?[cut-2,cut+2]:[cut-4,cut-2,cut,cut+3]).map(sample);
    if(level>=3)tests[2]=sample(cut+2);
    if(level===4)examples.splice(2,0,{x:cut+4,label:'Small'});
    return {type:'ai',examples,tests,cut,context:'Sort pretend fruit by weight. Below '+cut+' g is Small. At '+cut+' g or above it is Large. The model copies the label of the closest training weight. Ties use the earlier card.',
      prompt:level===1?'Label each fruit, then train and test.':level===4?'Find the incorrect label. Train without it and pass every test.':'Select examples from both groups. Train and test on new fruit.',
      hints:['Check every label against the weight rule.','Try all correctly labeled cards and leave out any incorrect one.'],explanation:'Training examples affect predictions. A perfect score on these few tests does not guarantee every prediction will be right.'};
  }
  function data(level,i){
    const counts=[1+i%4,2+Math.floor(i/4),1+(i*3+level)%5];
    const labels=['🍎','🍐','🍊'],total=counts.reduce((a,b)=>a+b);
    const prompt=['How many fruits were counted?', 'How many apples and oranges together?', 'How many more fruits are in the largest group than the smallest?', 'One pear was counted twice. What is the corrected total?'][level-1];
    const target=[total,counts[0]+counts[2],Math.max(...counts)-Math.min(...counts),total-1][level-1];
    return {type:'chart',counts,labels,target,prompt:'Build the chart. '+prompt,context:'Fruit survey · '+counts.flatMap((n,j)=>Array(n).fill(labels[j])).join(' ')+' · Chart the original observations before answering.',
      hints:['Record one mark for each picture.','The three bars should show '+counts.join(', ')+'.'],explanation:'The counts are '+counts.join(', ')+'. The answer is '+target+'.'};
  }
  function search(level,i){
    const values=Array.from({length:level===1?5:7},(_,n)=>2+i+n*(2+i%3));
    const target=values[(i*3+2)%values.length];
    const sort=level===2;
    const goal=sort?'Swap cards into increasing order.':level===1?'Scan from left to right to find '+target+'.':'Use middle search to find '+target+'.';
    return {type:'search',values,target,sort,prompt:goal+(level===4?' Then compare search costs.':''),
      context:sort?'Tap two values to swap their places. Check when the smallest is first.':level===1?'Open one card at a time, starting at the left.':'The hidden numbers increase from left to right. Tap the middle of the remaining cards. If two are in the middle, take the left one.',
      hints:[sort?'Put the smallest remaining value next.':'Use the last comparison to narrow the range.',sort?'The smallest is '+values[0]+'.':'The target is in position '+(values.indexOf(target)+1)+'.'],explanation:'In increasing order the values are '+values.join(', ')+'.'};
  }
  const safety=[
    ['A quiz wants your full name and home address.','Ask a trusted adult before sharing.','Enter everything to play.','Only share information needed for a task.'],
    ['A classmate posts an unkind comment.','Tell a trusted adult and avoid forwarding it.','Send it to the whole class.','Sharing a hurtful message can spread harm.'],
    ['A drawing app asks for access to your contacts.','Decline and ask why access is needed.','Allow every request.','Apps should only have permissions they need.'],
    ['A friend asks to use your sign-in code.','Keep it private.','Post the code in chat.','A code may let someone use your account.'],
    ['A generated answer has no sources.','Verify it with a reliable reference.','Trust it because it sounds confident.','Computer generated text can contain mistakes.'],
    ['Your team publishes a video.','Include captions and check they match the speech.','Use sound alone.','Captions help people who cannot hear the audio.'],
    ['A training set includes only sunny photos.','Test on cloudy photos too.','Assume it works in all weather.','Testing different conditions reveals gaps.'],
    ['A survey only asks one team about favorite sports.','Ask a wider range of students.','Say it represents everyone.','A narrow sample may leave people out.']
  ];
  function tasks(){
    const list=[];
    function add(family,level,i,task){list.push({...task,id:family+'-v53-L'+level+'-Q'+i,family,level});}
    for(let l=1;l<=4;l++){
      for(let i=0;i<12;i++){
        add('robot',l,i,robot(l,i));
        add('bugs',l,i,counter(l,i,true));add('variables',l,i,counter(l,i,false));
        for(const family of ['computer','internet'])add(family,l,i,order(family,l,i));
        add('ai',l,i,ai(l,i));add('data',l,i,data(l,i));add('search',l,i,search(l,i));
        if(i<4)add('algorithms',l,i,order('algorithms',l,i));
        const symbols=['🟣','🟡','🟢','🔵'],cycle=Array.from({length:Math.min(l+1,4)},(_,j)=>symbols[(j+i)%4]);
        if(l===4)cycle[2]=cycle[0];
        const offset=Math.floor(i/4),expected=Array.from({length:3},(_,j)=>cycle[(j+offset)%cycle.length]);
        add('patterns',l,i,{type:'pattern',symbols,expected,context:'Repeat this group · '+cycle.join(' '),prompt:'Continue the pattern with three taps.',
          prefix:Array.from({length:cycle.length+offset},(_,j)=>cycle[j%cycle.length]),hints:['Start over after each group.','The next color is '+expected[0]+'.'],explanation:'The next three are '+expected.join(' ')+'.'});
        const target=[1+i,4+i,16+i,32+i*2][l-1],weights=[32,16,8,4,2,1].slice(Math.min(2,4-l));
        add('bits',l,i,{type:'bits',target,weights,context:'Each lit switch adds its value. Watch the total as you build.',prompt:'Make '+target+' with binary lights.',
          hints:['Try the largest value that fits.','Use '+weights.filter(n=>target&n).join(' + ')+'.'],explanation:weights.filter(n=>target&n).join(' + ')+' = '+target+'.'});
        if(i<6){
          const word=['OWL','RUN','SKY','FUN','CAT','MAP'][i],shift=l>2?2:1;
          const code=[...word].map(c=>String.fromCharCode((c.charCodeAt(0)-65+shift)%26+65)).join('');
          add('cipher',l,i,{type:'choice',prompt:l%2?'Encode '+word+'.':'Decode '+code+'.',context:'Encoding shifts each letter forward '+shift+' place(s). Wrap after Z.',
            options:l%2?[code,word,code.split('').reverse().join('')]:[word,code,word.split('').reverse().join('')],answer:0,
            hints:['Reverse the shift for decoding.','Start with '+(l%2?code:word)[0]+'.'],explanation:word+' becomes '+code+'.'});
        }
      }
      for(let j=0;j<2;j++){
        const [context,right,wrong,explanation]=safety[2*l-2+j];
        add('digital',l,j,{type:'choice',context,prompt:'Which action is more responsible?',options:[right,wrong,'Ignore the question and let a stranger decide.'],answer:0,hints:['Think about who could be affected.',explanation],explanation});
      }
      if(l>=3)for(let i=12;i<20;i++)add('robot',l,i,robot(l,i));
    }
    return list;
  }
  function render(t,bench,{el,shuffle,active,fail,pass,note}){
    const area=el('div',{class:'lab53 '+t.type}),status=el('div',{class:'status53',role:'status'});
    bench.append(area,status);
    const button=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:()=>{if(active())fn();}},text);
    const row=(...kids)=>el('div',{class:'row53'},...kids);
    const message=text=>{status.textContent=text;};
    const check=(ok,text)=>{if(ok){area.querySelectorAll('button,select,input').forEach(b=>b.disabled=true);message('✓ Complete');pass();}else{fail(text);message(text);}};
    const output=(name,n)=>el('strong',{class:'value53'},name+' · '+n);
    function answer(target){
      const input=el('input',{inputmode:'numeric',type:'text',maxlength:3,'aria-label':'Your number'});
      const submit=()=>{if(!active())return;if(!/^\d+$/.test(input.value)){message('Enter a number first.');return;}
        check(Number(input.value)===target,'Check the values and try again.');};
      input.addEventListener('keydown',e=>{if(e.key==='Enter')submit();});
      return row(input,button('Check',submit,'primary53'));
    }
    if(t.type==='route'){
      const program=[],grid=el('div',{class:'robot-grid',role:'img'}),code=el('ol',{class:'blocks53'}),readout=el('div');
      let frame=0,timer=null;
      const stop=()=>{clearInterval(timer);timer=null;};
      function draw(f){
        const pos=f?.tile??12;
        grid.replaceChildren(...Array.from({length:16},(_,i)=>{
          const robot=i===pos,wall=t.walls.includes(i),star=i===t.goal,gem=t.gems.includes(i)&&!f?.collected.includes(i);
          return el('span',{class:robot?'robot':wall?'wall':star?'goal':''},robot?'🤖':wall?'■':star&&gem?'⭐💎':star?'⭐':gem?'💎':'·');
        }));
        const coords=i=>'row '+(Math.floor(i/4)+1)+' column '+(i%4+1);
        grid.setAttribute('aria-label','Robot '+coords(pos)+'. Star '+coords(t.goal)+'. Walls '+t.walls.map(coords).join(', ')+'. Gems '+t.gems.map(coords).join(', '));
        readout.replaceChildren(output('Step',frame),t.level===4?output('Gems',(f?.count||0)+' / '+t.gems.length):'');
        code.replaceChildren(...program.map((k,i)=>el('li',{class:i===f?.index?'now53':''},block(k),button('×',()=>edit(()=>program.splice(i,1)),'delete53'))));
        [...code.querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-label','Remove block '+(i+1)+' '+block(program[i])));
        if(!program.length)code.append(el('small',{},'Tap a block to begin.'));
      }
      function edit(fn){stop();frame=0;fn();draw();message('');}
      const controls=row();
      const add=k=>edit(()=>{if(program.length<24)program.push(k);});
      for(const k of ['N','E','S','W'])controls.append(button(block(k),()=>add(k)));
      if(t.level>=2){
        const count=el('select',{'aria-label':'Repeat count'},...[2,3,4,5,6].map(n=>el('option',{value:n},n+' times')));
        controls.append(count,button('Repeat',()=>add('x'+count.value)),button('End repeat',()=>add('end')));
      }
      if(t.level>=3)controls.append(button(block('sense'),()=>add('sense')));
      if(t.level===4)controls.append(button(block('collect'),()=>add('collect')));
      function execute(single){
        stop();
        const result=run(t,program);
        if(frame>=result.frames.length)frame=0;
        function tick(){
          if(!active()){stop();return;}
          if(document.hidden||!area.closest('.active')||document.querySelector('dialog[open]')){stop();message('Paused. Tap Run to continue.');return;}
          if(frame<result.frames.length){draw(result.frames[frame++]);}
          if(frame===result.frames.length){stop();check(result.ok,result.error);return;}
          message('Step '+frame+' of '+result.frames.length);
          if(!single&&timer===null)timer=setInterval(tick,360);
        }
        tick();
      }
      area.append(grid,readout,controls,code,row(button('Step',()=>execute(true)),button('▶ Run',()=>execute(false),'primary53'),button('Pause',()=>{stop();message('Paused.');}),button('Clear',()=>edit(()=>program.length=0))));
      draw();return;
    }
    if(t.type==='counter'||t.type==='bug'){
      const fix=t.type==='bug',ops=(fix?t.broken:t.ops).slice(),lines=el('div',{class:'lines53'}),tools=el('div');
      let step=0,selected=-1;
      function draw(){
        const values=machine(t.start,ops);
        lines.replaceChildren(output('Points',values[step]),...ops.map((op,i)=>{
          const text=(i+1)+'. '+describe(op);
          return fix?button(text,()=>{selected=i;draw();},i===selected?'now53':''):el('div',{class:i===step-1?'now53':''},text);
        }));
        if(fix&&selected>=0)tools.replaceChildren(el('b',{},'Replace line '+(selected+1)),row(...shuffle(t.choices.slice()).map(op=>button(describe(op),()=>{
          ops[selected]=op;step=0;selected=-1;tools.replaceChildren();draw();
        }))));
      }
      const trace=button('Step',()=>{step=(step+1)%(ops.length+1);draw();});
      area.append(lines,tools,row(trace,fix?button('Run test',()=>{
        step=ops.length;draw();check(machine(t.start,ops).at(-1)===t.target,'The final value does not match. Change one line.');
      },'primary53'):null));
      if(!fix)area.append(answer(t.target));
      draw();return;
    }
    if(t.type==='order'||t.type==='pattern'){
      const pattern=t.type==='pattern',expected=pattern?t.expected:t.order,selected=[],tray=row(),result=el('div',{class:'path53'});
      const options=pattern?t.symbols:shuffle([...t.order,...t.extras]);
      function draw(){
        result.textContent=(pattern?t.prefix.join(' ')+' → ':'')+(selected.join(pattern?' ':' → ')||'…');
        [...tray.children].forEach((b,i)=>b.disabled=selected.length===expected.length||(!pattern&&selected.includes(options[i])));
      }
      options.forEach(value=>tray.append(button(value,()=>{selected.push(value);draw();})));
      area.append(result,tray,row(button('Undo',()=>{selected.pop();draw();}),button('Check order',()=>{
        if(selected.length!==expected.length){message('Choose '+expected.length+' items.');return;}
        const index=expected.findIndex((v,i)=>selected[i]!==v);
        check(index<0,'Look again at position '+(index+1)+'.');
      },'primary53')));draw();return;
    }
    if(t.type==='ai'){
      const labels=t.examples.map(()=>null),cards=row(),report=el('div',{class:'report53'});
      t.examples.forEach((p,i)=>{
        const b=button('',()=>{
          labels[i]=t.level===1?(labels[i]==='Small'?'Large':'Small'):labels[i]?null:p.label;
          update();report.replaceChildren();message('Train again to see the effect.');
        });
        function update(){
          b.textContent=p.x+' g · '+(t.level===1?labels[i]||'Tap to label':p.label);
          b.setAttribute('aria-pressed',String(!!labels[i]));
        }
        update();cards.append(b);
      });
      area.append(el('b',{},t.level===1?'Tap again to change a label':'Choose training examples'),cards,button('Train & test',()=>{
        const samples=t.examples.flatMap((p,i)=>labels[i]?[{x:p.x,label:labels[i]}]:[]);
        if(!samples.length){message('Select examples to begin.');return;}
        const predictions=t.tests.map(p=>predict(samples,p.x));
        const hits=predictions.filter((v,i)=>v===t.tests[i].label).length;
        report.replaceChildren(output('Test score',hits+' / '+t.tests.length),...t.tests.map((p,i)=>el('div',{},p.x+' g → '+predictions[i]+(p.label===predictions[i]?' ✓':' · expected '+p.label))));
        const valid=labels.every((v,i)=>v?v===t.examples[i].label&&v===(t.examples[i].x<t.cut?'Small':'Large'):t.level!==1);
        check(valid&&hits===t.tests.length,'Check the labels and try including examples close to both sides of the cutoff.');
      },'primary53'),report);return;
    }
    if(t.type==='chart'){
      const counts=[0,0,0];
      t.labels.forEach((label,i)=>{
        const meter=el('div',{class:'bar53'}),number=el('b',{},'0');
        function update(by){counts[i]=Math.min(8,Math.max(0,counts[i]+by));number.textContent=counts[i];meter.style.width=counts[i]*12.5+'%';}
        const minus=button('−',()=>update(-1)),plus=button('+',()=>update(1));
        minus.setAttribute('aria-label','Remove one '+label);
        plus.setAttribute('aria-label','Add one '+label);
        area.append(el('div',{class:'chart53'},label,el('div',{},meter),number,minus,plus));
      });
      const chart=button('Check chart',()=>{
        if(counts.some((n,i)=>n!==t.counts[i])){fail('Recount each type of fruit.');message('Recount each type of fruit.');return;}
        area.querySelectorAll('button').forEach(b=>b.disabled=true);
        message('Chart ready. Answer the question above.');area.append(answer(t.target));
      },'primary53');
      area.append(chart);return;
    }
    if(t.type==='search'){
      const deck=row(),values=t.values.slice();
      let first=-1,lo=0,hi=values.length-1,tries=0;
      if(t.sort){values.reverse();const n=t.target%5;[values[n],values[n+1]]=[values[n+1],values[n]];}
      function tap(i){
        if(t.sort){
          if(first<0)first=i;
          else{[values[first],values[i]]=[values[i],values[first]];first=-1;}
          [...deck.children].forEach((b,j)=>{b.textContent=values[j];b.setAttribute('aria-pressed',String(j===first));});return;
        }
        const expected=t.level===1?lo:Math.floor((lo+hi)/2);
        if(i!==expected){check(false,t.level===1?'Start with the first unopened card.':'Choose the middle of the active cards.');return;}
        const value=values[i];deck.children[i].textContent=value;tries++;
        if(value===t.target){
          if(t.level<4){check(true);return;}
          [...deck.children].forEach(b=>b.disabled=true);
          area.append(el('b',{},'Found in '+tries+' checks. How many checks would a scan from the left take?'),answer(i+1));return;
        }
        if(value<t.target)lo=i+1;else hi=i-1;
        [...deck.children].forEach((b,j)=>b.disabled=j<lo||j>hi);
        message(value+(value<t.target?' is smaller. Look to the right.':' is larger. Look to the left.'));
      }
      values.forEach((v,i)=>deck.append(button(t.sort?v:'?',()=>tap(i))));
      area.append(deck);
      if(t.sort)area.append(button('Check sort',()=>check(values.every((v,i)=>v===t.values[i]),'Check each neighboring pair.'),'primary53'));
    }
  }
  return {activities,rows,levels,tasks,run,machine,predict,render,block,describe};
})();
