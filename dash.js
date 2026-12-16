'use strict';
const DragonDash=(()=>{
  const worlds=[
    ['Sunny Meadow',0,'#65caff','#ffffd6','#89cec3','#49af89','#88da61','#ad6444'],
    ['Mushroom Forest',500,'#91a0ff','#ffe5df','#b99dd8','#795dab','#66dfa4','#624978'],
    ['Golden Desert',1000,'#54ccf6','#fff4ae','#f4b675','#db794c','#ffdf70','#bd603b'],
    ['Snowy Mountains',2000,'#608de1','#ebfaff','#9dc5e9','#638cc5','#f4ffff','#6987ba'],
    ['Galaxy Road',3000,'#20174d','#8859c9','#5d46a4','#382d78','#81f4f2','#423076']
  ];
  const powers={shield:['Bubble','#3382d2','🫧'],magnet:['Magnet','#de425a','🧲'],boost:['Turbo','#eb7922','🚀'],flight:['Flight','#8241c9','🪽']};
  const ground=309,hero=145;
  const unlocked=meters=>worlds.reduce((n,w,i)=>meters>=w[1]?i:n,0);
  function badges(stats={}) {
    return [
      challenge('Little Runner','🏃','Run 500 meters in total.',stats.meters||0,500),
      challenge('Speed Champion','🚀','Run 2,000 meters in total.',stats.meters||0,2000),
      challenge('Gem Collector','💎','Collect 500 gems in Dragon Dash.',stats.gems||0,500),
      challenge('Galaxy Traveler','🌌','Reach Galaxy Road.',stats.meters||0,3000)
    ];
  }
  function fresh(stats,world) {
    return {meters:0,gems:0,scroll:0,height:0,velocity:0,jumps:0,world,
      start:stats.meters,previous:stats.best,items:[],effects:[],next:680,pattern:0,
      time:0,shield:false,magnet:0,boost:0,flight:0,safe:0,over:false};
  }
  function jump(run) {
    if(run.over || run.flight>0 || run.jumps>=2) return false;
    run.velocity=run.jumps?510:650;
    run.jumps++;
    return true;
  }
  function spawn(r,speed) {
    const n=r.pattern++,x=r.next;
    r.items.push({x,y:0,type:n%3===1?'pool':'rock'});
    for(let i=-2;i<=2;i++) r.items.push({x:x+i*42,y:137-i*i*16,type:'gem'});
    if(n%3===1) r.items.push({x:x+192,y:40,type:Object.keys(powers)[Math.floor(n/3)%4]});
    r.next+=Math.max(395,speed*(1.33+Math.random()*.48));
  }
  // Fixed 1/120 s steps keep collisions consistent across refresh rates.
  function step(r,stats,dt,event) {
    if(r.over) return;
    const speed=Math.min(510,272+r.time*3.6);
    const dx=speed*dt*(r.boost>0?1.42:1);
    r.time+=dt;r.scroll+=dx;
    const meters=Math.floor(r.scroll/8);
    stats.meters+=meters-r.meters;r.meters=meters;
    stats.best=Math.max(stats.best,meters);
    const zone=unlocked(stats.meters);
    if(zone>unlocked(r.start)) {r.world=zone;r.start=stats.meters;event('world');}
    for(const k of ['magnet','flight','boost','safe']) r[k]=Math.max(0,r[k]-dt);
    if(r.flight>0) {
      r.height+=(116+Math.sin(r.time*6)*10-r.height)*Math.min(1,dt*12);
      r.velocity=0;r.jumps=0;r.safe=.65;
    } else {
      r.velocity-=1710*dt;r.height+=r.velocity*dt;
      if(r.height>=217){r.height=217;r.velocity=Math.min(0,r.velocity);}
      if(r.height<=0) {r.velocity=0;r.height=0;r.jumps=0;}
    }
    if(r.boost>0) r.safe=.45;
    while(r.next<1040) spawn(r,speed);
    r.next-=dx;
    for(const item of r.items) {
      item.x-=dx;
      const gap=item.x-hero;
      if(item.type==='pool'||item.type==='rock') {
        const pool=item.type==='pool';
        if(Math.abs(gap)<(pool?43:34) && r.height<(pool?7:37)) {
          if(!r.safe && !r.shield) { r.over=true;event('crash');break; }
          if(!r.safe) {r.shield=false;r.safe=.9;event('pop');}
          item.gone=true;
        }
      } else {
        const rise=r.height+32-item.y;
        if(item.type==='gem' && r.magnet>0 && Math.abs(gap)<190) {
          item.x-=gap*dt*13;item.y+=rise*dt*13;
        }
        if(Math.abs(gap)<35 && Math.abs(rise)<(item.type==='gem'?43:59)) {
          item.gone=true;
          if(item.type==='gem') {r.gems++;stats.gems++;}
          else if(item.type==='shield') r.shield=true;
          else r[item.type]=item.type==='magnet'?8:5;
          event(item.type);
        }
      }
    }
    r.items=r.items.filter(o=>!o.gone && o.x>-60);
    r.effects=r.effects.filter(e=>(e.life-=dt)>0);
  }
  function canvas() {
    const c=el('canvas',{width:1800,height:800,class:'dash-scene','aria-label':'Dragon Dash running course'});
    c.getContext('2d').scale(2,2);
    return c;
  }
  function paint(canvas,r,sprite,reduced=false) {
    const c=canvas.getContext('2d'),n=r.world,[,,sky,horizon,far,near,grass,earth]=worlds[n];
    const offset=r.scroll,t=r.time;
    const scenery=reduced?0:offset;
    function ellipse(x,y,w,h,color) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
    }
    function shape(color,...points) {
      c.fillStyle=color;c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.fill();
    }
    function rect(x,y,w,h,color) {c.fillStyle=color;c.fillRect(x,y,w,h);}
    function line(x,y,u,v,width,color) {
      c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
    }
    const grad=c.createLinearGradient(0,0,0,280);grad.addColorStop(0,sky);grad.addColorStop(1,horizon);
    rect(0,0,900,400,grad);
    ellipse(729,89,60,60,'#fff9b644');ellipse(729,89,43,43,n===4?'#f9b4ff':'#fff49f');
    if(n===4) {
      c.save();c.translate(729,89);c.rotate(-.24);
      c.strokeStyle='#ffdaa9';c.lineWidth=6;c.beginPath();c.ellipse(0,0,72,13,0,0,Math.PI*2);c.stroke();c.restore();
    }
    if(n===3 || n===4) for(let i=0;i<84;i++){
      ellipse((i*211+900-offset*.06%900)%900,(i*83+(n===3?t*34:0))%310,i%3+1,i%3+1,'#ffffffbd');
    }
    if(n!==4) for(let i=0;i<5;i++) {
      const x=i*279-95-(scenery*.09)%279,y=83+((i+Math.floor(scenery*.09/279))%3)*27;
      ellipse(x,y,67,16,'#ffffffbf');ellipse(x-21,y-9,29,21,'#fff');ellipse(x+9,y-17,29,29,'#fff');
    }
    for(let layer=0;layer<2;layer++) {
      const gap=layer?194:275, color=layer?near:far;
      const scroll=scenery*(layer ? .24 : .13);
      for(let i=0;i<8;i++){
        const x=i*gap-scroll%gap;
        const y=(layer?207:155)+Math.sin((i+Math.floor(scroll/gap))*17)*27;
        if(n===3||n===4){
          shape(color,x-gap,315,x,y,x+gap,315);
          shape(n===3?'#effaff':'#bf91e8',x,y,x-50,y+1600/gap*5,x-18,y+19,x+8,y+40,x+22,y+28,x+52,y+41);
        } else ellipse(x,325,gap,325-y,color);
      }
    }
    for(let i=0;i<7;i++){
      const x=i*215-(scenery*.46)%215;
      c.save();c.translate(x,ground);const scale=.76+((i+Math.floor(scenery*.46/215))%3)*.13;c.scale(scale,scale);
      if(n===0) {
        line(0,0,0,-81,17,'#875339');
        ellipse(0,-82,46,42,'#248664');ellipse(-18,-97,32,33,'#43b761');ellipse(15,-109,32,30,'#69c957');
        ellipse(-14,-88,6,6,'#ff9573');ellipse(20,-111,6,6,'#ffec7c');
      } else if(n===1) {
        line(0,0,0,-80,29,'#fff0c6');ellipse(0,-78,60,14,'#ffbd89');
        c.beginPath();c.arc(0,-78,60,Math.PI,2*Math.PI);c.fillStyle='#ef637b';c.fill();
        for(let j=-1;j<=1;j++) ellipse(j*32,-111+Math.abs(j)*12,10,9,'#fff3c7');
      } else if(n===2) {
        line(0,0,0,-111,25,'#378f72');
        for(const k of [-1,1]){line(0,-43,k*30,-53,17,'#378f72');line(k*30,-53,k*30,-78+12*k,17,'#378f72');}
        ellipse(0,-123,9,7,'#fe6f76');
      } else if(n===3) {
        for(let j=0;j<3;j++){const y=-j*34,w=51-8*j;
          shape('#265279',-w,y,0,y-87,w,y);shape('#e9faff',-w*.76,y-21,0,y-87,w*.76,y-21,0,y-31);}
      } else {
        shape('#6744aa',-31,0,-17,-64,0,-117,26,-55,35,0);
        shape('#d2a1f4',-17,-64,0,-117,6,-54,-4,-11);
      }
      c.restore();
    }
    rect(0,ground,900,92,earth);rect(0,ground,900,22,grass);rect(0,ground,900,4,'#fffc');
    for(let i=0;i<24;i++){
      const x=i*48-offset%48;
      ellipse(x,ground+21,24,9,grass);
      line(x-17,352,x+4,344,6,'#ffffff32');line(x+12,378,x+28,372,7,'#32183c26');
      if((i+Math.floor(offset/48))%3===0) {line(x,307,x-4,297,4,grass);ellipse(x-4,295,5,5,'#fff7bc');}
    }
    function gem(x,y) {
      shape('#075387',x-16,y-4,x-9,y-13,x+9,y-13,x+16,y-4,x,y+15);
      shape('#37ddfa',x-13,y-4,x-8,y-10,x+8,y-10,x+13,y-4,x,y+11);
      shape('#2987ec',x-13,y-4,x+13,y-4,x,y+11);
      shape('#d5ffff',x-8,y-10,x,y-10,x-5,y-4,x-13,y-4);
      shape('#8dffff',x-5,y-4,x+5,y-4,x,y+11);
    }
    for(const o of r.items) {
      const x=o.x,y=ground-o.y;
      if(o.type==='gem') gem(x,y);
      else if(o.type==='pool'){
        ellipse(x,y,46,11,'#164482');ellipse(x,y-3,42,9,'#34c7fc');
        line(x-20,y-5,x+4,y-5,3,'white');
      } else if(o.type==='rock'){
        shape('#443451',x-31,y+2,x-24,y-31,x-8,y-48,x+15,y-43,x+31,y+2);
        shape('#897693',x-26,y-3,x-20,y-29,x-6,y-43,x+12,y-39,x+25,y-3);
        shape('#cebed1',x-20,y-29,x-6,y-43,x+12,y-39,x+2,y-25);
        shape('#635675',x+2,y-25,x+12,y-39,x+25,y-3,x-5,y-3);
      } else {
        const [,color,icon]=powers[o.type];ellipse(x,y,25,25,color);ellipse(x,y,21,21,'#fff');
        c.font='26px system-ui';c.textAlign='center';c.fillText(icon,x,y+9);
      }
    }
    const h=r.height,foot=ground-h;
    ellipse(hero,ground+2,Math.max(10,33-h*.12),6,'#1a383c55');
    if(!reduced) {
      for(const e of r.effects) {
        for(let i=0;i<7;i++)ellipse(hero+Math.cos(i)*80*(.5-e.life),e.y-Math.sin(i)*60*(.5-e.life),e.life*9,e.life*9,'#fff3ae');
      }
      if(r.flight || r.boost) for(let i=0;i<6;i++)line(60+i*7,foot-8-i*8,110,foot-8-i*8,5,['#ff9197','#ffc57a','#fff48f','#95ffc4','#8ddfff','#d7abff'][i]);
    }
    c.save();c.translate(hero,foot);
    if(r.shield || r.safe>0) {
      ellipse(0,-33,49,49,'#bbfaff68');c.strokeStyle='#eaffff';c.lineWidth=3;c.stroke();
      ellipse(-26,-60,7,5,'white');
    }
    const stride=reduced?0:Math.sin(t*19);
    if(!h) {c.translate(0,-Math.abs(stride)*5);c.rotate(stride*.055);}
    else c.rotate(Math.min(.21,-r.velocity*.00035));
    shape('#f64e67',-17,-39,-65,-44+stride*6,-53,-33,-63,-24+stride*6,-17,-24);
    if(sprite.complete && sprite.naturalWidth) {
      // Keep the portrait's painted ground shadow out of a midair jump.
      c.beginPath();c.rect(-47,-80,94,81);c.clip();
      c.drawImage(sprite,-47,-80,94,94);
    }
    c.restore();
  }
  function runner() {
    return Pet.portrait('dash-pet') || el('img',{src:'pet-dragon.svg',alt:''});
  }
  function preview() {
    const c=canvas(),sprite=runner(),r=fresh({meters:0,best:0},0);
    r.height=95;r.shield=true;
    r.items=[{x:152,y:0,type:'rock'},{x:570,y:0,type:'pool'},{x:802,y:66,type:'magnet'}];
    for(let i=-3;i<=3;i++) r.items.push({x:490+i*58,y:160-i*i*12,type:'gem'});
    const draw=()=>paint(c,r,sprite);
    sprite.onload=draw;draw();return c;
  }
  function mount(root,clock,stats,exit,playing) {
    const scene=canvas(),sprite=runner(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const button=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:fn},text);
    let world=unlocked(stats.meters),run=fresh(stats,world),state='ready',frame,previous,carry=0,beat=0;
    let messageUntil=0;
    const distance=el('b'),loot=el('b'),power=el('b'),best=el('b');
    const note=el('div',{class:'dash-note',role:'status'});
    const overlay=el('div',{class:'dash-overlay'});
    const pause=button('Ⅱ Pause',freeze);
    const jumpBtn=button('Jump ↑',act,'is-primary');
    const stage=el('div',{class:'dash-stage'},scene,note,overlay);
    const map=el('div',{class:'dash-map'});
    const selector=el('select',{'aria-label':'Starting world',onchange:()=>{
      world=Number(selector.value);run=fresh(stats,world);paint(scene,run,sprite,reduced);
    }});
    const hud=el('div',{class:'dash-hud'},distance,loot,power,best);
    root.replaceChildren(el('div',{class:'bar'},button('← Arcade',()=>exit()),el('h1',{},'Dragon Dash'),clock),
      hud,stage,el('div',{class:'dash-actions'},pause,jumpBtn),
      el('p',{class:'dash-help'},'Tap the course or press Space to jump. Jump again in the air to go higher. Avoid rocks and puddles.'),
      map,el('div',{class:'dash-tips'},'🫧 Block one hit · 🧲 Pull gems closer · 🚀 Race safely · 🪽 Fly over obstacles'));
    function label(node,value) { if(node.textContent!==value) node.textContent=value; }
    function update() {
      label(distance,run.meters+' m');label(loot,'💎 '+run.gems);label(best,'Best '+stats.best+' m');
      const active=Object.keys(powers).filter(k=>run[k]).map(k=>powers[k][2]+(k==='shield'?'':Math.ceil(run[k])+'s'));
      label(power,active.join(' ')||worlds[run.world][0]);
      if(run.time>=messageUntil) note.textContent='';
    }
    function screen(title,subtitle,action) {
      cancelAnimationFrame(frame);note.textContent='';
      pause.disabled=true;jumpBtn.disabled=true;
      overlay.hidden=false;
      overlay.replaceChildren(el('strong',{},title),el('span',{},subtitle));
      if(state!=='paused') {
        selector.replaceChildren(...worlds.map(([name,at],i)=>{
          const option=el('option',{value:i},name+(at>stats.meters?' · '+at+' m':''));
          option.disabled=at>stats.meters;return option;
        }));
        selector.value=String(world);overlay.append(selector);
      }
      overlay.append(button(action,start,'is-primary'));
      map.replaceChildren(...worlds.map(([name,at])=>el('span',{class:at<=stats.meters?'reached':''},(at<=stats.meters?'✓ ':'')+name,el('small',{},at+' m'))),
        el('small',{},stats.meters+' m traveled across all runs · '+stats.gems+' gems collected'));
      update();
    }
    function freeze() {
      if(state!=='running') return;
      state='paused';
      if(playing(false)) screen('Paused',run.meters+' m · '+run.gems+' gems','Resume');
    }
    function start() {
      if(state==='disposed'||state==='running') return;
      if(state!=='paused') {run=fresh(stats,world);beat=0;messageUntil=0;}
      if(!playing(true)) return;
      state='running';overlay.hidden=true;pause.disabled=false;jumpBtn.disabled=false;
      previous=performance.now();carry=0;frame=requestAnimationFrame(loop);
      jumpBtn.focus({preventScroll:true});
    }
    function act() {
      if(state==='running' && jump(run)) phrase([run.jumps===1?340:505],0,.17,'sine',.07,1.8);
    }
    function event(type) {
      if(type==='crash') return;
      if(type==='gem') {
        phrase([880+run.gems%5*80],0,.13,'sine',.045,1.22);
        if(!reduced) run.effects.push({life:.5,y:ground-run.height-38});
      } else {
        note.textContent=type==='world'?worlds[run.world][0]+' unlocked!':type==='pop'?'Bubble saved you!':powers[type][0]+'!';
        messageUntil=run.time+1.35;
        if(type==='pop') SND.switch(false);else SND.equip();
      }
    }
    function loop(now) {
      if(state!=='running') return;
      carry+=Math.max(0,Math.min(.1,(now-previous)/1000));previous=now;
      while(carry>=1/120 && !run.over) {step(run,stats,1/120,event);carry-=1/120;}
      paint(scene,run,sprite,reduced);
      if(run.over) {
        state='over';world=run.world;
        if(!playing(false)) return;
        const record=run.meters>run.previous;
        if(record) SND.win();else SND.bad();
        screen(record?'New best!':'Nice run!',run.meters+' m · '+run.gems+' gems','Run again');return;
      }
      if(run.time>=beat*.32) {
        const tune=[392,494,587,0,659,587,494,0,440,523,659,784,659,0,523,0];
        const hz=tune[beat%tune.length];
        if(hz) phrase([hz],0,.22,'sine',.028);
        if(beat%4===0) phrase([beat%16<8?196:220],0,.32,'triangle',.026);
        beat++;
      }
      update();frame=requestAnimationFrame(loop);
    }
    function keys(e) {
      if(e.target.tagName==='SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
      if(e.code==='Escape' || e.code==='KeyP') {
        if(!e.repeat) { if(state==='paused') start();else freeze(); }
        return;
      }
      if(!['Space','ArrowUp'].includes(e.code)) return;
      if(e.code==='Space' && e.target.tagName==='BUTTON' && e.target!==jumpBtn) return;
      e.preventDefault();
      if(!e.repeat) { if(state==='running') act();else start(); }
    }
    scene.addEventListener('pointerdown',e=>{if(e.isPrimary && e.button===0) {e.preventDefault();act();}});
    window.addEventListener('keydown',keys);
    window.addEventListener('blur',freeze);
    sprite.onload=()=>paint(scene,run,sprite,reduced);
    paint(scene,run,sprite,reduced);
    screen('Ready to run?',(Pet.state?.name||'Your dragon')+' · '+stats.meters+' m traveled','Start run');
    return {freeze,dispose(){
      state='disposed';cancelAnimationFrame(frame);sprite.onload=null;
      window.removeEventListener('keydown',keys);window.removeEventListener('blur',freeze);
    }};
  }
  return {preview,mount,badges,unlocked,fresh,jump,step};
})();
