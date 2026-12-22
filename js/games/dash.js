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
  const modes=[
    {name:'Beginner',at:0,mult:1,base:270,spacing:1.82},
    {name:'Adventure',at:500,mult:1.5,base:325,spacing:1.5},
    {name:'Expert',at:2000,mult:2,base:385,spacing:1.26}
  ];
  const courses=[
    ['rock','pool','fence','log','kite'],['mushroom','branch','roots','log','vine'],
    ['tumble','gap','cactus','rock','vulture'],['ice','snow','crystals','pool','icicles'],
    ['platform','gravity','meteor','gap','drone']
  ];
  const highBars=new Set(['kite','vine','vulture','icicles','drone']);
  const hurdles={fence:57,roots:51,cactus:65,crystals:63,meteor:56};
  // Higher-value pickups reward a longer run and a second jump.
  const values={1:['#37ddfa','#2987ec'],3:['#5df598','#098b67'],5:['#df9cff','#884ad7'],10:['#ffed73','#e99015'],25:['#ff8ae3','#7655ff']};
  const bonuses={5:1,10:2,20:5,30:10};
  function recordFor(stats,mode) {
    const saved=stats.records?.[mode];
    return saved && ['meters','gems','combo'].every(k=>Number.isSafeInteger(saved[k]) && saved[k]>=0)
      ? saved : {meters:0,gems:0,combo:0};
  }
  function fresh(stats,world,mode=0,gear={}) {
    return {meters:0,gems:0,scroll:0,height:0,velocity:0,jumps:0,world,mode,gear,
      start:stats.meters,previous:{...recordFor(stats,mode)},worldCount:1,
      pace:1,tier:0,ramp:0,combo:0,longest:0,extra:0,pop:0,items:[],effects:[],next:680,pattern:0,
      time:0,slide:0,low:0,burst:0,shield:false,magnet:0,boost:0,flight:0,safe:0,over:false};
  }
  function burst(run,kind) {
    run.burst=.43;run.burstKind=kind;run.burstY=ground-run.height;
  }
  function jump(run) {
    if(run.over || run.flight>0 || run.jumps>=2) return false;
    run.slide=0;
    run.velocity=run.jumps?510:650;
    run.jumps++;burst(run,'jump');
    return true;
  }
  function slide(run) {
    if(run.over || run.flight>0) return;
    if(run.height>0) run.velocity=-1100;
    run.slide=.72;
  }
  function spawn(r,speed) {
    const n=r.pattern++,x=r.next,mode=modes[r.mode];
    const choices=courses[r.world];
    let type=n===0?'rock':choices[(n+Math.floor(n/5))%choices.length];
    // Mix slide gates with jumps in the advanced courses.
    if(r.mode && n%7===3) type=choices[4];
    const gate=type==='branch'||type==='snow'||highBars.has(type);
    const item={x,y:0,type};
    r.items.push(item);
    // Sparse pickups. The high path calls for a well-timed second jump.
    if(n%3===0) {
      const value=n===0 || gate?1:n%150===0?25:n%75===0?10:n%36===0?5:n%15===0?3:1;
      r.items.push({x,y:gate?19:value>1?232:143,type:'gem',value});
    }
    // Skip alternate shield slots without replacing them with other protection.
    if(n%4===1) {
      const power=Object.keys(powers)[Math.floor(n/4)%4];
      if(power!=='shield' || (n%32===17 && !r.shield)) r.items.push({x:x+205,y:43,type:power});
    }
    const pair=r.mode && n%6===4 && type!=='platform' && type!=='mushroom';
    if(pair) r.items.push({x:x+speed*.99,y:0,type:gate?choices[2]:choices[4]});
    r.next+=speed*(mode.spacing+Math.random()*.29+(pair ? .99 : 0));
  }
  function updateObstacle(item,r,gap) {
    const distance=Math.abs(gap),t=r.time;
    if(highBars.has(item.type)) return distance<45 && (!r.slide || r.height>8);
    if(hurdles[item.type]) return distance<42 && r.height<hurdles[item.type];
    switch(item.type) {
      case 'branch': case 'snow':
        return distance<43 && !r.slide && r.height<115;
      case 'mushroom':
        if(distance<39 && r.height<44 && r.velocity<=0) {
          r.velocity=730;r.jumps=1;r.slide=0;burst(r,'jump');item.bounced=true;
        }
        return false;
      case 'gravity':
        if(distance<36 && !item.passed) {r.low=3;item.passed=true;}
        return false;
      case 'platform':
        item.y=55+Math.sin(t*3)*14;
        if(distance>63) return false;
        if(r.height>=item.y-9 && r.velocity<=0) {
          if(r.height<=item.y+4){r.height=item.y;r.velocity=0;r.jumps=0;}
          return false;
        }
        return r.height<9;
      case 'pool':return distance<43 && r.height<7;
      case 'gap':return distance<65 && r.height<9;
      case 'log':return distance<42 && r.height<34;
      case 'ice':return distance<41 && r.height<48;
      case 'tumble':return distance<35 && r.height<41;
      default:return distance<34 && r.height<37;
    }
  }
  // Each kilometre adds eight percentage points of starting speed.
  // Smoothstep avoids an abrupt change in jump timing at the marker.
  function pace(r,dt,event) {
    const tier=Math.min(7,Math.floor(r.meters/1000));
    if(tier>r.tier) {
      r.tier=tier;r.ramp=3;r.from=r.pace;
      event('speed');
    }
    if(r.ramp>0) {
      r.ramp=Math.max(0,r.ramp-dt);
      const t=1-r.ramp/3;
      r.pace=r.from+(Math.min(1.5,1+tier*.08)-r.from)*t*t*(3-2*t);
    }
    return modes[r.mode].base*r.pace;
  }
  function collect(r,stats,value) {
    // Only the pickup is multiplied. Flat bonuses repeat every 30 gems.
    const raw=value*modes[r.mode].mult+(stats.half===.5 ? .5 : 0);
    stats.half=raw-Math.floor(raw);
    r.combo++;
    r.longest=Math.max(r.longest,r.combo);
    r.bonus=bonuses[(r.combo-1)%30+1]||0;
    r.extra+=r.bonus;
    r.lastGem=Math.floor(raw)+r.bonus;
    r.gems+=r.lastGem;stats.gems+=r.lastGem;
  }
  function step(r,stats,dt,event) {
    if(r.over) return;
    const speed=pace(r,dt,event);
    // Retain the legacy all-mode best without guessing its difficulty.
    if(!Array.isArray(stats.records)) stats.records=[];
    if(!r.best) {
      r.best={...r.previous};
      stats.records[r.mode]=r.best;
    }
    const best=r.best;
    const dx=Math.min(720,speed*(r.boost>0?1.42:1))*dt;
    r.time+=dt;r.scroll+=dx;
    const meters=Math.floor(r.scroll/8);
    stats.meters+=meters-r.meters;r.meters=meters;
    stats.best=Math.max(stats.best,meters);
    best.meters=Math.max(best.meters,meters);
    if(r.previous.meters && meters>r.previous.meters && !r.passed) {r.passed=true;event('record');}
    const zone=unlocked(stats.meters);
    if(zone>unlocked(r.start)) {r.world=zone;r.worldCount++;r.start=stats.meters;event('world');}
    for(const k of ['magnet','flight','boost','safe','slide','low','burst','pop']) r[k]=Math.max(0,r[k]-dt);
    const prev=r.height;
    if(r.flight>0) {
      const landing=Math.min(1,r.flight/.75);
      r.height+=((116+Math.sin(r.time*6)*10)*landing-r.height)*Math.min(1,dt*12);
      r.velocity=0;r.jumps=0;r.safe=.65;
    } else {
      r.velocity-=(r.low?1270:1710)*dt;r.height+=r.velocity*dt;
      if(r.height>=217){r.height=217;r.velocity=Math.min(0,r.velocity);}
      if(r.height<=0) {r.velocity=0;r.height=0;r.jumps=0;if(prev>0) burst(r,'land');}
    }
    if(r.boost>0) r.safe=Math.max(r.safe,.45);
    while(r.next<1040) spawn(r,speed);
    r.next-=dx;
    for(const item of r.items) {
      const moving=item.type==='tumble'||item.type==='ice';
      item.x-=dx*(moving && item.x<420 ? 1.16:1);
      const gap=item.x-hero;
      if(item.type!=='gem' && !powers[item.type]) {
        if(updateObstacle(item,r,gap)) {
          if(!r.safe && !r.shield) {r.over=true;r.crash=item.type;event('crash');break;}
          if(!r.safe) {r.shield=false;r.pop=.42;event('pop');}
          item.gone=true;
        }
      } else {
        if(item.type==='gem') {
          if(gap < -35) {item.gone=true;r.combo=0;continue;}
          // Bring existing gems into the flight lane, without minting extras.
          if(r.flight>0) item.y+=(r.height+32-item.y)*Math.min(1,dt*18);
          if(r.magnet>0 && gap<225) {
            item.x-=gap*dt*6;
            item.y+=(r.height+32-item.y)*Math.min(1,dt*24);
          }
        }
        if(Math.abs(item.x-hero)<35 && Math.abs(r.height+32-item.y)<(item.type==='gem'?43:59)) {
          item.gone=true;
          if(item.type==='gem') {
            collect(r,stats,item.value||1);
            best.gems=Math.max(best.gems,r.gems);
            best.combo=Math.max(best.combo,r.longest);
          } else if(item.type==='shield') r.shield=true;
          else r[item.type]=item.type==='magnet'?8:5;
          event(item.type);
        }
      }
    }
    r.items=r.items.filter(o=>!o.gone && o.x>-90);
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
    function hint(x,y,text,color) {
      ellipse(x,y,16,16,color);c.textAlign='center';c.font='bold 24px system-ui';c.fillStyle='white';c.fillText(text,x,y+8);
    }
    function gem(x,y,value=1) {
      const [light,dark]=values[value];
      shape('#075387',x-16,y-4,x-9,y-13,x+9,y-13,x+16,y-4,x,y+15);
      shape(light,x-13,y-4,x-8,y-10,x+8,y-10,x+13,y-4,x,y+11);
      shape(dark,x-13,y-4,x+13,y-4,x,y+11);
      shape('#d5ffff',x-8,y-10,x,y-10,x-5,y-4,x-13,y-4);
      shape(value===25?'#ffea52':light,x-5,y-4,x+5,y-4,x,y+11);
      if(value>1) {
        c.textAlign='center';c.font='bold 19px system-ui';c.strokeStyle='#21224c';c.lineWidth=4;c.fillStyle='white';
        c.strokeText('+'+value,x,y-19);c.fillText('+'+value,x,y-19);
      }
    }
    const marker=hero+(r.previous.meters*8-offset);
    if(r.previous.meters && marker>=hero && marker<900) {
      c.save();c.setLineDash([6,7]);line(marker,94,marker,ground,3,'#ffffffcc');c.restore();
      c.textAlign='center';c.font='bold 17px system-ui';c.fillStyle='#382d5e';c.fillText('🏁 Best',marker,84);
    }
    function barrier(type,x) {
      const gate=highBars.has(type);
      c.save();c.translate(x,ground);
      if(!gate) ellipse(0,0,38,6,'#281b3c44');
      if(type==='fence') {
        for(const dx of [-26,0,26]) {
          shape('#874229',dx-8,0,dx-8,-51,dx,-62,dx+8,-51,dx+8,0);
          line(dx-3,-45,dx-3,-5,4,'#f4a55c');
        }
        for(const y of [-36,-17]) line(-35,y,35,y,10,'#ffce7a');
      } else if(type==='roots') {
        for(const d of [-1,1]) {
          line(0,-39,30*d,-4,18,'#65382c');line(0,-42,30*d,-7,6,'#be7846');
          ellipse(12*d,-45,16,9,'#7dc94a');
        }
        line(0,-40,0,-6,17,'#80402d');
      } else if(type==='cactus') {
        for(const d of [-1,1]) {
          line(0,-27,21*d,-27,15,'#167858');line(21*d,-27,21*d,-47+d*6,15,'#167858');
        }
        line(0,-56,0,-6,23,'#218957');line(-4,-56,-4,-6,5,'#91df6b');
        ellipse(0,-65,10,6,'#ff608d');
      } else if(type==='crystals'||type==='icicles') {
        if(gate) {c.save();line(-36,-121,36,-121,15,'#4f629e');c.translate(0,-120);c.scale(1,-1);}
        for(const d of [-1,1,0]) {
          const a=d*23,b=gate?-64:d?-42:-66;
          shape('#3260be',a-15,0,a,b,a+15,0);
          shape('#b5faff',a-12,-3,a,b+6,a+3,-4);
        }
        if(gate) c.restore();
      } else if(type==='meteor') {
        ellipse(0,-29,32,30,'#f87f54');ellipse(0,-28,27,26,'#644783');
        for(const [a,b] of [[10,-35],[-12,-20],[-8,-42]]) ellipse(a,b,7,6,'#342c56');
      } else if(type==='kite') {
        shape('#ff596e',-39,-92,0,-122,39,-92,0,-55);
        shape('#ffdd65',-39,-92,0,-122,0,-55);
        line(0,-55,36,-67,4,'#e7436c');
      } else if(type==='vine') {
        for(let i=-2;i<=2;i++) {
          line(i*16,-157,i*16,-76,6,'#205139');
          ellipse(i*16,-69+5*(i%2),12,16,'#51ad53');
          ellipse(i*16,-74,5,5,'#ffcf55');
        }
      } else if(type==='vulture') {
        const flap=reduced?0:Math.sin(t*11)*12;
        for(const d of [-1,1]) shape('#432d51',0,-67,48*d,-89+flap,30*d,-104+flap,0,-88);
        ellipse(0,-74,22,16,'#764c41');ellipse(-16,-80,13,12,'#fff4d6');
        shape('#ef9421',-38,-75,-21,-82,-21,-72);ellipse(-19,-83,3,3,'#28172d');
      } else {
        ellipse(0,-93,25,23,'#88eaff');ellipse(0,-80,43,17,'#4c3689');
        for(const d of [-1,0,1]) ellipse(d*22,-77,6,5,'#ffea64');
      }
      hint(gate?-46:0,gate?-29:-97,gate?'↓':'↑',gate?'#b42a56':'#21644e');
      c.restore();
    }
    for(const o of r.items) {
      const x=o.x,y=ground-o.y;
      if(o.type==='gem') gem(x,y,o.value);
      else if(highBars.has(o.type)||hurdles[o.type]) barrier(o.type,x);
      else if(o.type==='pool'){
        ellipse(x,y,46,11,'#164482');ellipse(x,y-3,42,9,'#34c7fc');
        line(x-20,y-5,x+4,y-5,3,'white');
      } else if(o.type==='rock'){
        shape('#443451',x-31,y+2,x-24,y-31,x-8,y-48,x+15,y-43,x+31,y+2);
        shape('#897693',x-26,y-3,x-20,y-29,x-6,y-43,x+12,y-39,x+25,y-3);
        shape('#cebed1',x-20,y-29,x-6,y-43,x+12,y-39,x+2,y-25);
        shape('#635675',x+2,y-25,x+12,y-39,x+25,y-3,x-5,y-3);
      } else if(o.type==='log'){
        line(x-26,ground-16,x+26,ground-16,35,'#643826');
        line(x-26,ground-16,x+26,ground-16,26,'#bc693e');
        ellipse(x-25,ground-16,14,15,'#ffce88');ellipse(x-25,ground-16,8,9,'#c88346');
        line(x-3,ground-20,x+20,ground-20,3,'#f8ac68');
      } else if(o.type==='gap'||o.type==='platform'){
        rect(x-64,ground,128,95,'#292043');
        for(let i=0;i<5;i++) shape('#f78c80',x-63+i*25,ground+80,x-51+i*25,ground+52,x-39+i*25,ground+80);
        if(o.type==='platform') {
          line(x-46,y,x+46,y,18,'#4c297f');line(x-46,y-5,x+46,y-5,9,'#7ef9fc');
        }
      } else if(o.type==='mushroom'){
        line(x,ground,x,ground-26,23,'#fff4dc');ellipse(x,ground-30,36,18,'#e44864');
        for(const k of [-1,0,1]) ellipse(x+k*19,ground-34,5,5,'white');
        hint(x,ground-74,'↑','#21644e');
      } else if(o.type==='tumble'){
        c.save();c.translate(x,ground-22);c.rotate(t*-7);
        ellipse(0,0,23,23,'#955229');
        for(let j=0;j<7;j++){c.rotate(.9);line(-24,-6,24,10,4,'#f3bb69');}c.restore();
      } else if(o.type==='ice'){
        rect(x-28,ground-53,56,53,'#295aac');rect(x-24,ground-49,48,44,'#5ad9ff');
        line(x-17,ground-25,x+1,ground-43,6,'#eeffff');line(x+2,ground-15,x+17,ground-30,4,'white');
      } else if(o.type==='branch'||o.type==='snow'){
        const cy=ground-77;
        if(o.type==='branch'){
          line(x-42,cy,x+42,cy,34,'#633523');line(x-40,cy-4,x+40,cy-4,19,'#ad6640');
          for(const k of [-1,1]) ellipse(x+32*k,cy-24,19,14,'#39874f');
        } else {
          const drop=Math.min(130,Math.max(0,o.x-245)*.55);
          ellipse(x,cy-drop,30,30,'#3866a2');ellipse(x,cy-drop-1,26,26,'white');
          ellipse(x-7,cy-drop+7,11,7,'#bcddff');
        }
        hint(x,cy+30,'↓','#b42a56');
      } else if(o.type==='gravity'){
        ellipse(x,ground-55,23,55,'#c38bffbb');
        hint(x,ground-66,'↟','#573592');
      } else {
        const [,color,icon]=powers[o.type];ellipse(x,y,25,25,color);ellipse(x,y,21,21,'#fff');
        c.font='26px system-ui';c.textAlign='center';c.fillText(icon,x,y+9);
      }
    }
    if(r.tryOn) c.translate(184,0);
    const h=r.height,foot=ground-h;
    ellipse(hero,ground+2,Math.max(10,33-h*.12),6,'#1a383c55');
    if(!reduced) {
      for(const e of r.effects) {
        for(let i=0;i<7;i++)ellipse(hero+Math.cos(i)*80*(.5-e.life),e.y-Math.sin(i)*60*(.5-e.life),e.life*9,e.life*9,'#fff3ae');
      }
      if(r.flight || r.boost) for(let i=0;i<6;i++)line(60+i*7,foot-8-i*8,110,foot-8-i*8,5,['#ff9197','#ffc57a','#fff48f','#95ffc4','#8ddfff','#d7abff'][i]);
    }
    if(!reduced && r.boost>0) {
      for(let i=0;i<7;i++) {
        const x=136-(i*53+t*400)%170;
        line(x-33,foot-8-i*9,x,foot-8-i*9,3,'#fffbd6');
      }
    }
    if(!reduced && r.pop>0) {
      const radius=48+(.42-r.pop)*115;
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5;
        ellipse(hero+Math.cos(a)*radius,foot-33+Math.sin(a)*radius,r.pop*14,r.pop*14,'#e0fcff');
      }
    }
    const gear=r.gear||{};
    if(gear.trail) {
      const rainbow=['#ff6086','#ffb435','#ffed77','#77ffad','#60d9ff','#ad77ff'];
      const symbols={spark:'✨',bubble:'🫧',blossom:'🌸',fire:'🔥',ice:'❄️',galaxy:'✦'};
      c.save();c.textAlign='center';
      if(gear.trail==='rainbow') rainbow.forEach((color,i)=>line(8,foot-51+i*7,119,foot-51+i*7,7,color));
      else if(gear.trail==='bolt') shape('#fff472',7,foot-24,70,foot-57,63,foot-38,124,foot-45,49,foot-12,55,foot-32);
      else {
        if(gear.trail==='galaxy')line(15,foot-33,118,foot-33,27,'#573daaba');
        for(let i=0;i<8;i++) {
          const ratio=(i/8+(reduced?0:t*.88))%1;
          c.globalAlpha=1-ratio*.8;c.font=(24-ratio*10)+'px system-ui';
          c.fillStyle=rainbow[i%6];c.fillText(symbols[gear.trail],119-ratio*111,foot-26+Math.sin(ratio*14+i)*13);
        }
      }
      c.restore();
    }
    if(r.burst>0 && gear[r.burstKind]) {
      const fx=gear[r.burstKind],y=r.burstY,progress=reduced ? .45 :1-r.burst/.43;
      c.save();c.globalAlpha=1-progress*.85;c.textAlign='center';
      if(fx==='portal'){
        for(let j=0;j<3;j++) {ellipse(hero,y,36+progress*54-j*9,17-j*4,['#a66bff','#5fe3ff','#4e2998'][j]);}
      } else if(fx==='comic') {
        c.font='bold 29px system-ui';c.lineWidth=5;c.strokeStyle='#70244a';c.fillStyle='#ffef50';
        c.strokeText('POW!',hero+57,y-70-progress*22);c.fillText('POW!',hero+57,y-70-progress*22);
      } else {
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/7;
          const dx=Math.cos(angle)*(30+85*progress),dy=Math.sin(angle)*(20+80*progress);
          if(fx==='fireworks') line(hero+dx*.55,y-dy*.55,hero+dx,y-dy,5,['#fff465','#ff538c','#53faff'][i%3]);
          else {c.font='22px system-ui';c.fillText(({star:'⭐',cloud:'☁️',butterfly:'🦋'})[fx],hero+dx,y-dy);}
        }
      }
      c.restore();
    }
    c.save();c.translate(hero,foot);
    if(r.slide && !h) c.scale(1.16,.46);
    if(r.shield || (!reduced && r.pop>.25)) {
      ellipse(0,-33,49,49,'#bbfaff68');c.strokeStyle='#eaffff';c.lineWidth=3;c.stroke();
      ellipse(-26,-60,7,5,'white');
      if(r.pop>.25) {
        line(13,-78,28,-53,3,'white');line(28,-53,12,-43,3,'white');line(12,-43,40,-12,3,'white');
      }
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
    return Pet.portrait('dash-pet') || el('img',{src:'assets/images/pets/pet-dragon.svg',alt:''});
  }
  function preview() {
    const c=canvas(),sprite=runner(),r=fresh({meters:0,best:0},0);
    r.height=95;r.shield=true;
    r.items=[{x:152,y:0,type:'rock'},{x:570,y:0,type:'pool'},{x:802,y:66,type:'magnet'}];
    [1,3,5,10,25].forEach((value,i)=>r.items.push({x:365+i*74,y:157-(i-2)**2*15,type:'gem',value}));
    const draw=()=>paint(c,r,sprite);
    sprite.onload=draw;draw();return c;
  }
  function tryOn(gear,slot) {
    const c=canvas(),sprite=runner(),r=fresh({meters:0,best:0},0,0,gear);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const begin=performance.now();r.tryOn=true;
    function draw(now) {
      if(!c.isConnected) return;
      r.time=reduced ? .26 :(now-begin)/1000;
      const cycle=r.time%1.85;
      r.scroll=r.time*210;r.height=cycle<.85?Math.sin(cycle*Math.PI/.85)*116:0;
      r.burstKind=cycle<.85?'jump':'land';r.burstY=ground;
      r.burst=Math.max(0,.43-(cycle<.85?cycle:cycle-.85));
      const ctx=c.getContext('2d');ctx.save();ctx.scale(1.37,1.37);ctx.translate(0,-57);
      paint(c,r,sprite,reduced);ctx.restore();
      if(!reduced) requestAnimationFrame(draw);
    }
    if(reduced) sprite.onload=()=>draw(begin);
    requestAnimationFrame(draw);return c;
  }
  function mount(root,clock,stats,exit,playing,gear={},testModes=false) {
    const scene=canvas(),sprite=runner(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const button=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:fn},text);
    let mode=0,world=unlocked(stats.meters),run=fresh(stats,world,mode,gear),state='ready',frame,previous,carry=0,beat=0;
    let messageUntil=0;
    const distance=el('b'),loot=el('b'),power=el('b'),best=el('b');
    const speed=el('b'),combo=el('b'),report=el('section',{class:'dash-report'}),records=el('section',{class:'dash-records'});
    const note=el('div',{class:'dash-note',role:'status'});
    const overlay=el('div',{class:'dash-overlay'});
    const pause=button('Ⅱ Pause',freeze);
    const jumpBtn=button('Jump ↑',act,'is-primary');
    const slideBtn=button('Slide ↓',duck);
    const difficulty=el('select',{'aria-label':'Difficulty',onchange:()=>{mode=Number(difficulty.value);showRecords();update();}});
    const stage=el('div',{class:'dash-stage'},scene,note,overlay);
    const map=el('div',{class:'dash-map'});
    const selector=el('select',{'aria-label':'Starting world',onchange:()=>{
      world=Number(selector.value);
      paint(scene,fresh(stats,world,mode,gear),sprite,reduced);
      label(power,worlds[world][0]);
    }});
    const hud=el('div',{class:'dash-hud'},distance,loot,speed,combo,best,power);
    const actions=el('div',{class:'dash-actions'},pause,slideBtn,jumpBtn);
    root.replaceChildren(el('div',{class:'bar'},button('← Arcade',()=>exit()),el('h1',{},'Dragon Dash'),Guide.tutorial('dash'),clock),
      hud,stage,actions,report,records,
      el('p',{class:'dash-help'},'Follow ↑ to jump and ↓ to slide. Tap or press Space to jump. Repeat in midair for a double jump. Swipe down or press ↓ to slide or land quickly.'),
      el('div',{class:'dash-tips'},'Blue 1 · Green 3 · Purple 5 · Gold 10 · Rainbow 25 💎 · Collect 5, 10, 20 or 30 in a row for +1, +2, +5 or +10. Repeat every 30!'),
      map,el('div',{class:'dash-tips'},'🫧 Rare bubble · Blocks one obstacle · 🧲 Pull gems closer · 🚀 Race safely · 🪽 Fly over obstacles'));
    function label(node,value) { if(node.textContent!==value) node.textContent=value; }
    function showRecords() {
      records.replaceChildren(el('h2',{},'Personal bests'),el('small',{},'All-time distance · '+stats.best+' m'),
        ...modes.map(({name},i)=>{
          const b=recordFor(stats,i);
          return el('div',{class:i===mode?'selected':''},el('strong',{},name),
            el('span',{},b.meters+' m'),el('span',{},'💎 '+b.gems),el('span',{},'🔥 '+b.combo));
        }));
    }
    function results() {
      const tips={branch:'Slide under the branch.',snow:'Slide under the snow.',gap:'Jump near the edge and jump again in the air.',
        ice:'Ice moves toward you. Jump a little earlier.',tumble:'Jump early over the rolling tumbleweed.',
        platform:'Land on top of the moving platform.',pool:'Jump across the water.',log:'Jump over the log.',rock:'Jump just before the rock.'};
      const metric=(title,value,won)=>el('div',{},el('small',{},title),el('strong',{},value),won?el('small',{},'🏆 New best'):null);
      if(highBars.has(run.crash)) tips[run.crash]='Slide under the down arrow. Stay low!';
      if(hurdles[run.crash]) tips[run.crash]='Jump a little earlier at the up arrow!';
      const pet=Pet.state?.name || 'Ollie';
      report.replaceChildren(el('h2',{},modes[run.mode].name+' · Run results'),
        el('div',{class:'dash-metrics'},
          metric('Distance',run.meters+' m',run.meters>run.previous.meters),
          metric('Gems','💎 '+run.gems,run.gems>run.previous.gems),
          metric('Best combo','🔥 '+run.longest,run.longest>run.previous.combo),
          metric('Top pace',run.pace.toFixed(2)+'×'),metric('Worlds',run.worldCount)),
        el('p',{},pet+' says “'+(run.passed?'You beat your record! ':'Great effort! ')+(tips[run.crash]||'Try another run!')+'”'),
        run.extra?el('small',{},run.extra+(run.extra===1?' combo gem':' combo gems')+' included in your total.'):el('small',{},'Catch five gems in a row for a bonus.'));
    }
    function update() {
      label(distance,run.meters+' m');
      label(loot,'💎 '+run.gems);
      const left=run.previous.meters-run.meters;
      label(best,state==='running' && left>=0 && left<=100 && run.previous.meters ? (left+1)+' m to beat best' :
        'Best '+recordFor(stats,state==='running'?run.mode:mode).meters+' m');
      label(speed,'⚡ '+run.pace.toFixed(2)+'×');
      speed.style.color=run.pace>=1.5?'#b32736':run.pace>=1.32?'#ab490d':run.pace>=1.16?'#785310':'#15684a';
      label(combo,'🔥 '+run.combo+' combo');
      const active=Object.keys(powers).filter(k=>run[k]).map(k=>powers[k][2]+(k==='shield'?'':Math.ceil(run[k])+'s'));
      if(run.low) active.push('Low gravity');
      if(run.flight>0 && run.flight<=2) active.splice(0,active.length,'🪽 Landing in '+Math.ceil(run.flight)+'s');
      label(power,state==='running'||state==='paused' ? active.join(' ')||worlds[run.world][0] : worlds[world][0]);
      if(run.time>=messageUntil) note.textContent='';
    }
    function screen(title,subtitle,action) {
      cancelAnimationFrame(frame);note.textContent='';
      pause.disabled=true;slideBtn.disabled=true;jumpBtn.disabled=true;
      actions.hidden=true;records.hidden=false;report.hidden=state!=='over';
      if(state==='over') results();
      showRecords();
      overlay.hidden=false;
      overlay.replaceChildren(el('strong',{},title),el('span',{},subtitle));
      if(state!=='paused') {
        selector.replaceChildren(...worlds.map(([name,at],i)=>{
          const option=el('option',{value:i},name+(!testModes && at>stats.meters?' · '+at+' m':''));
          option.disabled=!testModes && at>stats.meters;return option;
        }));
        selector.value=String(world);
        difficulty.replaceChildren(...modes.map(({name,mult,at},i)=>{
          const locked=!testModes && at>stats.meters;
          const option=el('option',{value:i},name+' · '+mult+'× 💎'+(locked?' · '+at+' m':''));
          option.disabled=locked;return option;
        }));
        difficulty.value=String(mode);
        overlay.append(el('div',{class:'dash-selects'},selector,difficulty));
      }
      overlay.append(button(action,start,'is-primary'));
      map.replaceChildren(...worlds.map(([name,at])=>el('span',{class:at<=stats.meters?'reached':''},(at<=stats.meters?'✓ ':'')+name,el('small',{},at+' m'))),
        el('small',{},stats.meters+' m traveled across all runs · '+stats.gems+' gems collected'));
      update();
    }
    function freeze() {
      if(state!=='running') return;
      state='paused';
      if(playing(false)) screen('Paused',run.meters+' m · '+run.gems+(run.gems===1?' gem':' gems'),'Resume');
    }
    function start() {
      if(state==='disposed'||state==='running') return;
      if(state!=='paused') {run=fresh(stats,world,mode,gear);beat=0;messageUntil=0;}
      if(!playing(true,state!=='paused')) return;
      actions.hidden=false;report.hidden=true;records.hidden=true;
      state='running';overlay.hidden=true;update();pause.disabled=false;slideBtn.disabled=false;jumpBtn.disabled=false;
      previous=performance.now();carry=0;frame=requestAnimationFrame(loop);
      jumpBtn.focus({preventScroll:true});
    }
    function act() {
      if(state==='running' && jump(run)) phrase([run.jumps===1?340:505],0,.17,'sine',.07,1.8);
    }
    function duck() {
      if(state!=='running') return;
      slide(run);phrase([340],0,.12,'sine',.05,.45);
    }
    function event(type) {
      if(type==='crash') return;
      if(type==='gem') {
        note.textContent=run.bonus?'🔥 '+run.combo+' combo! +'+run.bonus+' bonus 💎':'+'+run.lastGem+' 💎';
        messageUntil=run.time+(run.bonus?1.25:.65);
        phrase(run.bonus?[880,1100,1320]:[820+Math.min(30,run.combo)*18],.06,.13,'sine',.045,1.22);
        if(!reduced) run.effects.push({life:.5,y:ground-run.height-38});
      } else {
        if(type==='speed'||type==='record') {
          note.textContent=type==='record'?'🏆 New personal best!':'⚡ '+run.tier*1000+' m · Speed up!';
          messageUntil=run.time+1.6;
          phrase([520,660,780],.07,.18,'sine',.06);
          if(!reduced) run.effects.push({life:.5,y:ground-run.height-38});
          return;
        }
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
        const record=run.meters>run.previous.meters;
        if(record) SND.win();else SND.bad();
        const tip=' · 🔥 '+run.longest+' best combo';
        screen(record?'New best!':'Nice run!',run.meters+' m · '+run.gems+(run.gems===1?' gem':' gems')+tip,'Run again');return;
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
      if(document.querySelector('dialog[open]')) return;
      if(e.target.tagName==='SELECT' || e.altKey || e.ctrlKey || e.metaKey) return;
      if(e.code==='Escape' || e.code==='KeyP') {
        if(!e.repeat) { if(state==='paused') start();else freeze(); }
        return;
      }
      if(e.code==='ArrowDown') { e.preventDefault();if(!e.repeat) duck();return; }
      if(!['Space','ArrowUp'].includes(e.code)) return;
      if(e.code==='Space' && e.target.tagName==='BUTTON' && e.target!==jumpBtn) return;
      e.preventDefault();
      if(!e.repeat) { if(state==='running') act();else start(); }
    }
    let touch=null;
    scene.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || state!=='running') return;
      e.preventDefault();
      if(e.pointerType==='mouse') {act();return;}
      touch=e.clientY;
      if(scene.hasPointerCapture?.(e.pointerId)===false && e.isTrusted) scene.setPointerCapture(e.pointerId);
    });
    scene.addEventListener('pointermove',e=>{
      if(e.isPrimary && touch!==null && e.clientY-touch>22) {touch=null;duck();}
    });
    scene.addEventListener('pointerup',e=>{
      if(!e.isPrimary || touch===null) return;
      if(e.clientY-touch>22) duck();else act();
      touch=null;
    });
    scene.addEventListener('pointercancel',()=>{touch=null;});
    window.addEventListener('keydown',keys);
    window.addEventListener('blur',freeze);
    sprite.onload=()=>paint(scene,run,sprite,reduced);
    paint(scene,run,sprite,reduced);
    screen('Ready to run?','Speed rises every 1,000 m · Up to 1.50×','Start run');
    return {freeze,dispose(){
      state='disposed';cancelAnimationFrame(frame);sprite.onload=null;
      window.removeEventListener('keydown',keys);window.removeEventListener('blur',freeze);
    }};
  }
  return {preview,tryOn,mount,badges,unlocked,fresh,jump,slide,step,modes};
})();
