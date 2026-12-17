'use strict';
// Only known blocks and palette indices are stored. Programs never execute JavaScript.
const Studio=(()=>{
  const prefix='learningPlayground.project.v1.';
  const palette=['#ffffff','#193458','#225bd2','#10a88b','#ffbc38','#ec597c','#8e55df'];
  const colors=['Eraser','Ink','Blue','Jade','Gold','Rose','Purple'];
  const blocks={paint:'Paint',right:'Right →',left:'Left ←',up:'Up ↑',down:'Down ↓',next:'Next color',repeat:'Repeat',end:'End repeat'};
  const empty=()=>Array(64).fill(0);
  const allowed=k=>typeof k==='string'&&(/^(paint|right|left|up|down|next|end|repeat[2-8])$/.test(k));
  function valid(p){
    return p&&typeof p.name==='string'&&p.name.length<=40&&Array.isArray(p.data)&&
      (p.type==='pixel'?p.data.length===64&&p.data.every(v=>Number.isInteger(v)&&v>=0&&v<palette.length):
        p.type==='code'&&p.data.length<=48&&p.data.every(allowed));
  }
  function run(program){
    const steps=[],frames=[],pixels=empty();
    let start=-1,count,x=0,y=0,color=1;
    const error=message=>({error:message,frames});
    if(!program.length)return error('Add a block to begin.');
    if(program.length>48||!program.every(allowed))return error('Invalid program.');
    for(const [i,k] of program.entries()){
      if(k.startsWith('repeat')){
        if(start!==-1)return error('Finish the first loop before starting another.');
        start=steps.length;count=Number(k.at(-1));
      }else if(k==='end'){
        if(start<0||steps.length===start)return error('Put blocks between Repeat and End repeat.');
        const body=steps.slice(start);
        for(let n=1;n<count;n++)steps.push(...body);
        start=-1;
      }else steps.push({i,k});
    }
    if(start!==-1)return error('Add End repeat.');
    for(const {i,k} of steps){
      if(k==='paint')pixels[y*8+x]=color;
      if(k==='next')color=color%6+1;
      if(k==='right')x++;
      if(k==='left')x--;
      if(k==='up')y--;
      if(k==='down')y++;
      if(x<0||x>7||y<0||y>7)return error('Block '+(i+1)+' leaves the grid. Change direction.');
      frames.push({pixels:pixels.slice(),cursor:y*8+x,color,i});
    }
    return {frames};
  }
  function projects(){
    const items=[];
    for(let i=0;i<AppStore.length;i++){
      const key=AppStore.key(i);
      if(!key?.startsWith(prefix))continue;
      try{
        const p=JSON.parse(AppStore.getItem(key));
        if(valid(p))items.push({...p,key});
      }catch{ /* Leave unreadable records untouched for backup. */ }
    }
    return items.sort((a,b)=>b.at-a.at);
  }
  function open(type='projects'){
    const d=Activities.dialog('Creative studio'),btn=Activities.btn;
    d.classList.add('studio54');
    let dirty=false;
    const leave=()=>!dirty||confirm('Leave without saving these edits?');
    const close=()=>{if(leave())d.close();};
    d.addEventListener('cancel',e=>{e.preventDefault();close();});
    function head(id,label){
      dirty=false;
      d.replaceChildren(el('div',{class:'tools54'},el('h2',{},label),btn('How to play',()=>Guide.open(id)),Guide.tutorial(id),btn('Close',close)));
      d.scrollTop=0;
    }
    function library(){
      head('projects','📁 My Projects');
      d.append(el('p',{},'Saved on this device. Save a progress backup to take your projects with you.'),
        el('div',{class:'tools54'},btn('New pixel art',()=>edit('pixel')),btn('New program',()=>edit('code'))));
      const items=projects();
      if(!items.length)d.append(el('p',{},'Your first saved project will appear here.'));
      for(const p of items){
        const pixels=p.type==='pixel'?p.data:run(p.data).frames.at(-1)?.pixels||empty();
        const thumb=el('span',{class:'thumb54','aria-hidden':true},...pixels.map(n=>el('i',{style:'background:'+palette[n]})));
        d.append(el('div',{class:'entry54'},thumb,btn(p.name,()=>edit(p.type,p)),el('small',{},p.type==='pixel'?'Pixel art':'Program')));
      }
    }
    function edit(id,p){
      const pixel=id==='pixel',label=pixel?'Pixel Studio':'Code Playground';
      head(id,(pixel?'🎨 ':'🧱 ')+label);
      let key=p?.key,data=p?.data.slice()||(pixel?empty():[]),color=2,frame=0,row=0;
      const history=[],redo=[];
      const name=el('input',{maxlength:40,'aria-label':'Project name',value:p?.name||label+' '+(projects().length+1),oninput:()=>{dirty=true;status.textContent='Unsaved changes';}});
      const status=el('p',{role:'status'},'Creative practice · No stars or gems used');
      function save(copy){
        const title=name.value.trim();
        if(!title){status.textContent='Give your project a name first.';return;}
        try{
          const dest=copy||!key?prefix+Date.now()+'-'+Math.random().toString(36).slice(2):key;
          const saved=copy?(title.slice(0,34)+' copy'):title;
          AppStore.setItem(dest,JSON.stringify({name:saved,type:id,data,at:Date.now()}));
          key=dest;name.value=saved;dirty=false;status.textContent='✓ Saved · '+saved;
        }catch{status.textContent='Could not save. Check available storage.';}
      }
      d.append(el('div',{class:'tools54'},name,btn('Save',()=>save(false),'go51'),btn('Save a copy',()=>save(true)),btn('My Projects',()=>{if(leave())library();})),status);
      const panel=el('div',{class:'panel54'}),grid=el('div',{class:'pixels54'}),tools=el('div'),readout=el('p',{}),list=el('div',{class:'blocks54'});
      d.append(panel);panel.append(el('div',{},grid,readout),tools);
      const toolbar=(...kids)=>el('div',{class:'tools54'},...kids);
      const undo=btn('Undo',()=>restore(history,redo)),again=btn('Redo',()=>restore(redo,history));
      function restore(from,to){if(from.length){to.push(data);data=from.pop();changed();}}
      function change(fn){
        history.push(data.slice());if(history.length>100)history.shift();redo.length=0;fn();changed();
      }
      function changed(){dirty=true;frame=0;status.textContent='Unsaved changes';draw();}
      function draw(f){
        undo.disabled=!history.length;again.disabled=!redo.length;
        const cells=pixel?data:f?.pixels||empty();
        [...grid.children].forEach((tile,i)=>{
          tile.style.background=palette[cells[i]];
          tile.classList.toggle('cursor54',!pixel&&i===(f?.cursor??0));
          tile.setAttribute('aria-label','Row '+(1+(i>>3))+' column '+(1+i%8)+' '+colors[cells[i]]);
        });
        if(pixel){
          readout.textContent='Row '+(row+1)+' · '+cells.slice(row*8,row*8+8).map(v=>Number(v!==0)).join(' ')+' · 1 = painted';
          return;
        }
        readout.textContent='Step '+frame+' · Color '+colors[f?.color||1];
        list.replaceChildren(...data.map((k,i)=>{
          const label=k.startsWith('repeat')?'Repeat × '+k.at(-1):blocks[k];
          const remove=btn((i+1)+' · '+label+' ×',()=>change(()=>data.splice(i,1)),f?.i===i?'current54':'');
          remove.setAttribute('aria-label','Remove block '+(i+1)+' '+label);
          return remove;
        }));
      }
      for(let i=0;i<64;i++)grid.append(pixel?btn('',()=>{row=i>>3;change(()=>data[i]=color);}):el('span',{}));
      if(pixel){
        const swatches=toolbar(...colors.map((s,i)=>btn(s,()=>{color=i;select();})));
        function select(){[...swatches.children].forEach((b,i)=>{b.style.borderBottom='6px solid '+palette[i];b.setAttribute('aria-pressed',i===color);});}
        select();tools.append(el('p',{},'Pick a color and tap squares to paint. Try making a mirror image.'),swatches);
      }else{
        const count=el('select',{'aria-label':'Repeat count'},...[2,3,4,5,6,7,8].map(n=>el('option',{value:n},'× '+n)));
        const add=k=>{if(data.length===48){status.textContent='48 blocks full. Try a loop.';return;}change(()=>data.push(k));};
        tools.append(el('p',{},'Start at the top left. Try Repeat × 3, Paint, Right, End repeat. Tap a numbered block to remove it.'),
          toolbar(...Object.keys(blocks).slice(0,6).map(k=>btn(blocks[k],()=>add(k)))),
          toolbar(count,btn('Repeat',()=>add('repeat'+count.value)),btn('End repeat',()=>add('end'))));
        function play(single){
          const result=run(data),n=result.frames.length;
          frame=single?(frame>=n?Math.min(n,1):frame+1):n;
          draw(result.frames[frame-1]);
          status.textContent=frame<n?'Step '+frame+' of '+n:result.error||'✓ Program complete';
        }
        tools.append(toolbar(btn('Step',()=>play(true)),btn('Run',()=>play(false),'go51'),btn('Restart',()=>{frame=0;draw();status.textContent='Ready';})));
      }
      tools.append(toolbar(undo,again,btn('Clear',()=>change(()=>data=pixel?empty():[]))),list);
      draw();
    }
    if(type==='projects')library();else edit(type);
    d.showModal();
  }
  return {run,valid,projects,open};
})();
