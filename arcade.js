'use strict';
const Arcade = (() => {
  const key='learningPlayground.island.v1';
  const lock=AppStore.sandbox?'ollie.test.island':'learningPlayground.island.play';
  const side=8, size=side*side;
  const materials={
    w:['Wood','#edba76','#c38147','#a86337',1],
    s:['Stone','#b8cbd3','#809fae','#617c93',1],
    g:['Grass','#a1dd70','#66a852','#438567',1],
    b:['Brick','#f58c71','#cf6054','#a84649',2],
    a:['Sand','#ffe399','#efbf67','#d89954',2],
    p:['Water','#55d8fa','#279eda','#207dbd',2],
    v:['Glass','#c2f4fe','#78cadd','#5393b1',3],
    d:['Door','#ffcc87','#ad6a43','#804736',3],
    r:['Roof','#ff8a9a','#d84668','#ab3651',3],
    t:['Tree','#92d975','#56a45a','#367f58',4],
    f:['Flowers','#fa9dc0','#db5583','#974969',4],
    l:['Lantern','#ffe674','#efa441','#d57435',4],
    m:['Magic','#d6a2ff','#9a65dd','#693bbb',5]
  };
  const ranks=['Beginner','Apprentice','Architect','Designer','Master Builder'];
  const skins=[['Lagoon',0],['Sunset',3],['Moonlight',5]];
  const cells=()=>Array(size).fill('');
  const indexes=Array.from({length:size},(_,i)=>i);
  const x=i=>i%side, y=i=>Math.floor(i/side);
  const at=(a,b)=>a+side*b;
  const top=s=>s.slice(-1);
  const level=w=>AppStore.sandbox && w.testAll ? 5 : Math.min(5,1+Math.floor(w.wins.length/2));
  const baseGems=w=>w.wins.length+(w.dash?.gems||0)+(AppStore.sandbox?w.testGems||0:0)-w.skies.reduce((n,i)=>n+skins[i][1],0);
  const gems=w=>GemShop.balance(w,baseGems(w));
  const allowance=a=>(10+a.extra*5)*60000;
  const matches=(c,width,height,fn)=>indexes.some(i=>x(i)+width<=side && y(i)+height<=side &&
    Array.from({length:width*height},(_,j)=>fn(c[i+j%width+side*Math.floor(j/width)],j)).every(Boolean));
  const missions=[
    ['Boardwalk','Make a straight row of 4 wood tops.',c=>[1,4].some(n=>matches(c,n,4/n,s=>top(s)==='w'))],
    ['Lookout','Stack 8 blocks on one square.',c=>c.some(s=>s.length===8)],
    ['Splash pool','Make a 5 × 5 square of water.',c=>matches(c,5,5,s=>s==='p')],
    ['River crossing','Lay 3 water tiles in a row. Top each with wood.',c=>[1,3].some(n=>matches(c,n,3/n,s=>s==='pw'))],
    ['Little cottage','Make 3 stacks in a row. Put a roof on glass, a door and glass, in that order.',c=>[1,3].some(n=>matches(c,n,3/n,(s,j)=>s.endsWith(j===1?'dr':'vr')))],
    ['Twenty bricks','Use exactly 20 brick blocks anywhere on your island.',c=>c.join('').split('b').length===21],
    ['Mirror garden','Make a row of 5 tops in this order — tree, flowers, lantern, flowers, tree.',c=>[1,5].some(n=>matches(c,n,5/n,(s,j)=>top(s)==='tflft'[j]))],
    ['Park walk','In Explore, walk to 8 different squares in one visit.',(_,visited)=>visited.size>=8]
  ];
  const unlimited=w=>!!(AppStore.sandbox && w.testTime);
  function fresh(day) {
    return {version:1,day,used:0,board:cells(),wins:[],pet:27,skies:[0],sky:0};
  }
  function load(day) {
    const raw=AppStore.getItem(key);
    const w=raw===null?fresh(day):JSON.parse(raw);
    const subset=(a,n)=>Array.isArray(a) && new Set(a).size===a.length && a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
    if(w?.version!==1 || typeof w.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(w.day) ||
       !Number.isInteger(w.used) || w.used<0 || w.used>1200000 || !indexes.includes(w.pet) ||
       !Array.isArray(w.board) || w.board.length!==size ||
       !w.board.every(s=>typeof s==='string'&&s.length<=8&&[...s].every(k=>Object.hasOwn(materials,k))) ||
       !subset(w.wins,missions.length) || !subset(w.skies,skins.length) ||
       !w.skies.includes(0) || !w.skies.includes(w.sky)) throw Error('Invalid island');
    if(w.dash!==undefined && !['gems','meters','best'].every(k=>Number.isSafeInteger(w.dash?.[k]) && w.dash[k]>=0)) throw Error('Invalid running record');
    GemShop.prepare(w,baseGems(w));
    if(day>w.day) { w.day=day;w.used=0; }
    return w;
  }
  function badges() {
    let won=[];
    try { won=load(Rewards.arcade.day).wins; } catch { /* Keep other trophies available. */ }
    return [
      challenge('First Adventure','🎮','Unlock Pet Island',Number(Rewards.arcade.owned),1),
      challenge('Tower Builder','🏰',missions[1][1],Number(won.includes(1)),1),
      challenge('Island Explorer','🐾',missions[7][1],Number(won.includes(7)),1),
      challenge('Master Builder','🏝️','Finish every island challenge',won.length,missions.length)
    ];
  }
  // Breadth-first walk. A pond needs a bridge and high ledges need steps.
  function route(board,from,to) {
    const queue=[[from]], seen=new Set([from]);
    for(const path of queue) {
      const i=path[path.length-1];
      if(i===to) return path.slice(1);
      for(const j of [i+1,i-1,i+side,i-side]) {
        if(!indexes.includes(j)||seen.has(j)||Math.abs(x(i)-x(j))>1) continue;
        if('ptlf'.includes(top(board[j])) && board[j]) continue;
        if(Math.abs(height(board[i])-height(board[j]))>1) continue;
        seen.add(j);queue.push([...path,j]);
      }
    }
    return null;
  }
  const height=s=>s.length-(s.startsWith('p')?1:0);
  function rotate(i,turns) {
    while(turns-->0) i=at(side-1-y(i),x(i));
    return i;
  }
  const order=indexes.slice().sort((a,b)=>x(a)+y(a)-x(b)-y(b));
  // All SVG markup comes from fixed artwork, numeric coordinates and validated block IDs.
  function cube(k) {
    const [,cap,left,right]=materials[k];
    const detail={
      w:'<path d="M-23 -7l37 18m-19-27 35 17M-32 5 0 20l32-15" fill="none" stroke="#8d4926" opacity=".4"/>',
      b:'<path d="M-33 -10 0 6l33-16M-17 -18l33 16M-33 9 0 25l33-16M-17 1v8m9 6v6m20-16v10m9-5v6" stroke="#ffd3aa" fill="none"/>',
      v:'<path d="M-24 -9l15-8m-9 11 7-4m20 26 13-13" stroke="white" stroke-width="3"/>',
      d:'<path d="M-25 5l17 8v18l-17-8z" fill="#673f39"/><circle cx="-13" cy="21" r="2" fill="gold"/>',
      m:'<path class="is-spark" d="M0-37l4 11 10 3-10 4-4 11-4-11-10-4 10-3Z" fill="white"/>'
    };
    if(k==='r') return '<path d="M-33 0 0-39 33 0 0 16Z" fill="#ff7979"/><path d="M0-39V16L33 0Z" fill="#c23d5e"/><path d="M-33 0 0 16 33 0" stroke="#9b3856" fill="none" stroke-width="4"/>';
    if(k==='t') return '<ellipse rx="21" ry="9" fill="#16413b" opacity=".23"/><path d="M0 0V-37" stroke="#955935" stroke-width="10"/><path d="M-26-19 0-68 26-19Q0-3-26-19" fill="#248964"/><path d="M-21-37 0-76 21-37Q0-24-21-37" fill="#56bc66"/><path d="M-15-52 0-80 15-52Q0-41-15-52" fill="#ade368"/>';
    if(k==='l') return '<path d="M0 0V-35" stroke="#714351" stroke-width="5"/><circle cy="-38" r="22" fill="#fff096" opacity=".35"/><rect x="-10" y="-48" width="20" height="23" rx="4" fill="#ffed87" stroke="#b15a41" stroke-width="3"/><path d="M-15-48 0-59 15-48Z" fill="#ae4658"/>';
    if(k==='f') return [-14,0,14].map(v=>'<g transform="translate('+v+' '+(v?0:-7)+')"><path d="M0 3v-15" stroke="#398154" stroke-width="4"/><circle cy="-15" r="8" fill="'+(v?'#ff7297':'#fff')+'"/><circle cy="-15" r="4" fill="#ffcc44"/></g>').join('');
    if(k==='p') return '<path d="M-33 0 0-16 33 0 0 16Z" fill="#32b7ed" stroke="#79e1ff"/><path d="M-16 0q4 4 9 0t9 0m1-5q5 4 11 0" fill="none" stroke="white" stroke-width="2"/>';
    return '<path d="M-33-21 0-5V16L-33 0Z" fill="'+left+'"/><path d="M33-21 0-5V16L33 0Z" fill="'+right+'"/><path d="M-33-21 0-37 33-21 0-5Z" fill="'+cap+'" stroke="#ffffff80"/>'+(detail[k]||'');
  }
  function scene(w,angle,preview=false) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox',preview?'0 50 560 375':'0 0 560 460');
    svg.setAttribute('class','is-scene sky'+w.sky);
    svg.setAttribute('aria-label','Pet Island');
    const pet=Pet.portrait('')?.getAttribute('src') || 'pet-owl.svg';
    const base=Math.max(139, ...order.map(j=>{
      const stack=w.board[rotate(j,4-angle)];
      return height(stack)*21+66-16*(x(j)+y(j));
    }));
    const offset=preview?135:base;
    if(!preview && base>139) svg.setAttribute('viewBox','0 0 560 '+(base+321));
    let art='<circle cx="469" cy="105" r="33" fill="#fff4b1"/>';
    for(const [cx,cy] of [[90,103],[364,75],[501,150]]) art+='<path transform="translate('+cx+' '+cy+')" d="M-44 0a14 14 0 0 1 17-18 23 23 0 0 1 43-3A19 19 0 0 1 42 0Z" fill="white" opacity=".78"/>';
    art+='<path d="M0 166Q90 155 180 166T360 166T560 166V600H0Z" fill="#29bad1" opacity=".42"/>';
    for(let n=0;n<39;n++) art+='<path d="M'+(n*137%550)+' '+(185+n*37%274)+'q6 4 12 0t12 0" fill="none" stroke="#fff9" stroke-width="2"/>';
    for(const j of order) {
      const i=rotate(j,4-angle),stack=w.board[i];
      const dx=280+33*(x(j)-y(j)),dy=offset+16*(x(j)+y(j));
      art+='<g data-cell="'+i+'" transform="translate('+dx+' '+dy+')"><path d="M-33 0 0 16V47L-33 31Z" fill="#bf794e"/><path d="M33 0 0 16V47L33 31Z" fill="#885340"/><path d="M-33 0 0 16 33 0v9L0 25-33 9Z" fill="#549c4b"/><path class="is-top" d="M-33 0 0-16 33 0 0 16Z" fill="'+((x(i)+y(i))%2?'#abe16f':'#99d668')+'" stroke="#daf291"/>';
      let z=0;
      for(const k of stack) {
        art+='<g transform="translate(0 '+(-z)+')">'+cube(k)+'</g>';
        if(k!=='p') z+=21;
      }
      if(i===w.pet) art+='<g class="is-pet" transform="translate(0 '+(-z)+')"><ellipse rx="20" ry="8" fill="#183b3655"/><image href="'+pet+'" x="-35" y="-59" width="70" height="70"/></g>';
      art+='</g>';
    }
    svg.innerHTML=art;
    return svg;
  }
  function sample() {
    const w=fresh('');
    for(const i of [0,6,9,15,24,48,55]) w.board[i]='t';
    for(const i of [4,12,20,28,36,44,52,60]) w.board[i]='p';
    for(const i of [32,33,34,35,36,37,38,39]) w.board[i]+='w';
    for(const i of [17,18,19]) w.board[i]=i===18?'dr':'vr';
    for(const i of [26,29,42,43,50,47,57]) w.board[i]='f';
    w.board[31]='l';w.board[40]='l';w.pet=35;
    return scene(w,0,true);
  }
  let session=null, pending=false, ticket=0, released=Promise.resolve();
  const root=()=>$('#arcade');
  const button=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:fn},text);
  const time=ms=>fmt(Math.ceil(Math.max(0,ms)/1000));
  const clockDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
  function dashBadges() {
    let stats;
    try { stats=load(Rewards.arcade.day).dash; } catch { /* Keep other badges available. */ }
    return DragonDash.badges(stats);
  }
  function lobby(message='') {
    const account=Rewards.arcade, balance=Pet.availableStars;
    const header=el('div',{class:'bar'},button('← Home',goHome),el('h1',{},'Fun Arcade'));
    root().replaceChildren(header);
    let w;
    try { w=load(account.day); }
    catch { root().append(el('p',{role:'alert'},'Your island could not be read. It has not been replaced. Check your backup.'));return; }
    const remaining=unlimited(w)?allowance(account):allowance(account)-w.used;
    const valid=balance!==null && account.day && account.day===clockDay() && w.day===account.day;
    const buy=(game,extension)=>{
      const title=game==='dash'?'Dragon Dash':'Pet Island',cost=extension?30:150;
      if(balance<cost) return button('Earn '+(cost-balance)+' more stars →',goHome,'is-primary');
      return button(extension?'Add 5 minutes · 30 ⭐':'Unlock forever · 150 ⭐',async e=>{
        if(pending || !confirm((extension?'Add 5 arcade minutes for today':'Unlock '+title+' permanently on this device')+' for '+cost+' stars? You’ll have '+(balance-cost)+' left.')) return;
        pending=true;e.currentTarget.disabled=true;
        const error=await Rewards.buyArcade(extension,account.day,account.extra,game);
        pending=false;updateHeader();
        if(!error) SND.buy();
        if(location.hash==='#arcade') lobby(error || (extension?'5 minutes added!':title+' unlocked!'));
      },'is-primary');
    };
    const summary=el('div',{class:'dash-summary'},
      el('b',{},unlimited(w)?'Unlimited test time':time(remaining)+' left today'),
      button('💎 Gem Shop · '+gems(w),()=>navigate('arcade/shop'),'gem-enter'),
      el('small',{},'Both games share 10 daily minutes. Extra time costs 30 stars per 5 minutes, up to 20 minutes a day. Resets at local midnight.'));
    if(!valid) summary.append(el('p',{},'Check My stars and the device date before playing.'));
    else if(remaining<=0 && (account.owned||account.dash)) summary.append(account.extra>=2?
      el('p',{},'That’s 20 minutes today! Come back tomorrow.'):buy(account.owned?'island':'dash',true));
    if(message) summary.append(el('div',{class:'is-status',role:'status'},message));
    const cards=el('div',{class:'dash-cards'});
    const card=(game,title,owned,preview,desc,detail)=>{
      const panel=el('div',{class:'is-offer'},el('strong',{},owned?'✓ Permanently unlocked':'150 ⭐ to unlock'),
        el('h2',{},title),el('p',{},desc),el('small',{},detail));
      if(valid && !owned) panel.append(el('progress',{value:Math.min(balance,150),max:150,'aria-label':title+' unlock progress'}),buy(game,false));
      if(valid && owned && remaining>0) panel.append(button('Play '+title+' →',()=>navigate('arcade/'+game),'is-primary'));
      cards.append(el('article',{class:'is-feature','data-game':game},el('div',{class:'is-preview'},preview),panel));
    };
    card('island','Pet Island',account.owned,account.owned && w.board.some(Boolean)?scene(w,0):sample(),
      'Stack blocks, build a cottage and take '+(Pet.state?.name||'Ollie')+' exploring.',w.wins.length+' / 8 challenges · Spend gems on skies');
    card('dash','Dragon Dash',account.dash,DragonDash.preview(),
      'Jump, slide and collect gems across five worlds and three difficulty modes.',
      'Best '+(w.dash?.best||0)+' m · '+(w.dash?.meters||0)+' m traveled');
    root().append(summary,cards);
    if(account.owned) root().append(advancedPanel('Island badges',badges()));
    if(account.dash) root().append(advancedPanel('Dragon Dash badges',dashBadges()));
    focusHeading();
  }
  function leave() {
    ticket++;
    if(!session) return true;
    const s=session;
    session=null;
    s.runner?.dispose();
    clearInterval(s.ticker);clearInterval(s.walk);
    try { charge(s);saveWorld(s);return true; }
    catch { toast('Could not save your latest island changes.');return false; }
    finally { s.release(); }
  }
  function pause(message='Your arcade progress is saved.') {
    if(!session && !['#arcade/island','#arcade/dash'].includes(location.hash)) return;
    if(!leave()) message='Save failed. Check your storage and backup.';
    history.replaceState(null,'','#arcade');
    updateHeader();lobby(message);
  }
  function charge(s) {
    const now=performance.now();
    if(!s.resting && !unlimited(s.w)) s.w.used=Math.min(s.limit,s.w.used+Math.max(0,Math.round(now-s.since)));
    s.since=now;
  }
  function saveWorld(s) {
    if(AppStore.getItem(key)!==s.snapshot) throw Error('Island changed');
    GemShop.record(s.w,baseGems(s.w),s.label || 'Island challenge',s.runId);
    s.label=s.runner?'Dragon Dash':null;
    const raw=JSON.stringify(s.w);
    AppStore.setItem(key,raw);
    s.snapshot=raw;
  }
  function tick(s,save=false) {
    if(session!==s) return false;
    charge(s);
    if(clockDay()!==s.w.day || (!unlimited(s.w) && s.w.used>=s.limit)) {
      pause('Time’s up! Your island is saved.');return false;
    }
    if(save) {
      try { saveWorld(s); }
      catch { pause('Could not save. Check storage or reload before playing.');return false; }
    }
    s.clock.textContent=unlimited(s.w)?'∞ Test':'⏱ '+time(s.limit-s.w.used);
    return true;
  }
  function open(path) {
    show('arcade');
    if(path==='arcade') return lobby();
    if(path==='arcade/shop') {
      try {
        const world=load(Rewards.arcade.day);
        GemShop.showShop(root(),world,async (product,action)=>{
          if(!navigator.locks?.request) throw Error('Safe purchases require Web Locks.');
          await released;
          return navigator.locks.request(lock,{ifAvailable:true},held=>{
            if(!held) throw Error('Pause your game in the other tab first.');
            const snapshot=AppStore.getItem(key);
            const latest=load(Rewards.arcade.day);
            if(latest.shop.balance!==world.shop.balance || JSON.stringify(latest.shop.gear)!==JSON.stringify(world.shop.gear)) {
              throw Error('Your collection changed. Reopen the shop.');
            }
            GemShop.change(latest,product.id,action);
            saveWorld({w:latest,snapshot,label:product.name});
            world.shop=latest.shop;
            return world;
          });
        });
      } catch {root().replaceChildren(button('← Arcade',()=>navigate('arcade')),el('p',{},'Check your island backup. Gems could not be read.'));}
      return;
    }
    const dash=path==='arcade/dash';
    const token=++ticket;
    const back=msg=>{if(token===ticket) pause(msg);};
    if(!navigator.locks?.request) return back('Use a browser with Web Locks to save your island safely.');
    root().replaceChildren(el('p',{},'Opening your game…'));
    // Wait for this tab's previous play lock to finish releasing before
    // checking whether another tab is playing.
    released=released.then(()=>{
      if(token!==ticket) return;
      return navigator.locks.request(lock,{ifAvailable:true},held=>{
        if(token!==ticket) return;
        if(!held) return back('The arcade is already open in another tab.');
        updateHeader();
        const account=Rewards.arcade;
        if(!(dash?account.dash:account.owned) || Pet.availableStars===null || account.day!==clockDay() || document.hidden) return back('');
        const w=load(account.day);
        if(w.day!==account.day) return back('Check the device date to resume.');
        if(!unlimited(w) && w.used>=allowance(account)) return back('Time’s up for this session.');
        return new Promise(resolve=>{
          session={w,snapshot:AppStore.getItem(key),since:performance.now(),release:resolve,
            limit:allowance(account),clock:el('b',{class:'is-clock'}),visited:new Set([w.pet]),
            tool:'w',angle:0,undo:[],mode:'Build',walk:null,focus:w.pet};
          const s=session;
          if(dash) {
            s.resting=true;
            w.dash ||= {best:0,meters:0,gems:0};
            s.runner=DragonDash.mount(root(),s.clock,w.dash,()=>pause(),(running,newRun)=>{
              if(newRun) s.runId=Date.now();
              s.label='Dragon Dash';
              if(!tick(s,true)) return false;
              s.resting=!running;
              return true;
            },w.shop.gear,!!(AppStore.sandbox && w.testModes));
          } else render(s);
          if(tick(s,true)) s.ticker=setInterval(()=>tick(s,true),1000);
          focusHeading();
        });
      });
    }).catch(()=>back('Could not open the game. Check storage and your backup.'));
  }
  function complete(s) {
    const w=s.w,before=level(w);
    const earned=[];
    missions.forEach(([name,,test],i)=>{
      if(!w.wins.includes(i) && test(w.board,s.visited)) {
        w.wins.push(i);earned.push(name);
      }
    });
    if(!earned.length) return false;
    s.message=earned.join(' + ')+' ✓  +'+earned.length+' 💎'+(level(w)>before?' · New level! '+ranks[level(w)-1]:'');
    SND.win();return true;
  }
  function plan(s) {
    const grid=el('div',{class:'is-plan'});
    for(const j of indexes) {
      const i=rotate(j,4-s.angle),stack=s.w.board[i],k=top(stack);
      const tile=el('span',{'data-cell':i,style:'background:'+(materials[k]?.[1]||'#c5eb96'),
        title:(materials[k]?.[0]||'Ground')+' · '+stack.length});
      if(i===s.w.pet) tile.append(Pet.portrait('')||el('img',{src:'pet-owl.svg',alt:''}));
      else if(stack) tile.append(el('b',{},materials[k][0].slice(0,2)),el('small',{},stack.length));
      grid.append(tile);
    }
    return grid;
  }
  function draw(s) {
    const svg=s.flat?plan(s):scene(s.w,s.angle);
    const target=svg.querySelector('[data-cell="'+s.focus+'"]');
    target.classList.add('is-cursor');
    s.canvas.replaceChildren(svg);
    s.note.textContent=s.message||'';
    const stack=s.w.board[s.focus];
    s.info.textContent=(x(s.focus)+1)+', '+(y(s.focus)+1)+' · '+(materials[top(stack)]?.[0]||'Ground')+' · '+stack.length+'/8';
  }
  function edit(s,i) {
    if(!tick(s)) return;
    s.focus=i;s.message='';
    const w=s.w,stack=w.board[i],tool=s.tool;
    if(s.mode==='Explore') {
      clearInterval(s.walk);
      const steps=route(w.board,w.pet,i);
      if(!steps) {s.message='Try a clear path. Use wood over water or steps up high walls.';draw(s);return;}
      if(!steps.length) {
        s.message=(Pet.state?.name||'Ollie')+' says hello!';
        SND[Pet.state?.species||'owl']();draw(s);return;
      }
      s.walk=setInterval(()=>{
        if(!tick(s)) return;
        w.pet=steps.shift();s.visited.add(w.pet);
        if(!steps.length) clearInterval(s.walk);
        const near=[w.pet-1,w.pet+1,w.pet-8,w.pet+8].map(i=>top(w.board[i]||''));
        const reaction=near.includes('f')?'Those flowers smell lovely!':near.includes('t')?'A shady spot!':w.board[w.pet]==='pw'?'Across the bridge!':'Keep walking!';
        s.message=s.visited.size+' squares explored · '+reaction;
        const won=complete(s);
        if(!tick(s,true)) return;
        if(won) render(s);else {SND.place(s.visited.size);draw(s);}
      },300);
      return;
    }
    if(s.mode!=='Build') { s.message='Choose Build or Explore to use the map.';draw(s);return; }
    if(tool==='erase' && !stack) s.message='This square is already clear.';
    else if(i===w.pet) s.message='Use Explore to move your pet first.';
    else if(tool!=='erase' && stack.length>=8) s.message='That’s the tallest stack!';
    else if(tool==='p' && stack) s.message='Place water on an empty square.';
    else if(tool!=='erase' && stack && 'tflr'.includes(top(stack))) s.message='Remove the decoration or roof before building higher.';
    else if(tool!=='erase' && top(stack)==='p' && tool!=='w') s.message='Add wood to build a bridge over water.';
    else {
      s.undo.push([i,stack]);if(s.undo.length>60) s.undo.shift();
      w.board[i]=tool==='erase'?stack.slice(0,-1):stack+tool;
      const won=complete(s);
      if(!tick(s,true)) return;
      if(won) render(s);else {SND.place(w.board[i].length);draw(s);}
      return;
    }
    draw(s);
  }
  function render(s) {
    const w=s.w,lvl=level(w);
    s.canvas=el('div',{class:'is-map',tabindex:0,role:'application','aria-label':'Island grid. Use arrows to move and Enter to act.',
      onclick:e=>{
        const tile=e.target.closest('[data-cell]');
        if(tile) edit(s,Number(tile.dataset.cell));
      },onkeydown:e=>{
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:8,ArrowUp:-8}[e.key];
        if(delta) {
          e.preventDefault();
          const j=rotate(s.focus,s.angle),next=j+delta;
          if(indexes.includes(next)&&Math.abs(x(j)-x(next))<=1) s.focus=rotate(next,4-s.angle);
          draw(s);
        } else if(e.key==='Enter'||e.key===' ') {e.preventDefault();edit(s,s.focus);}
      }});
    s.info=el('small',{'aria-live':'polite'});
    s.note=el('div',{class:'is-status',role:'status'});
    const switchMode=mode=>{
      clearInterval(s.walk);s.mode=mode;s.message='';render(s);
    };
    const tabs=el('div',{class:'is-tabs'},...['Build','Explore','Goals','Skies'].map(mode=>
      el('button',{'aria-pressed':String(s.mode===mode),onclick:()=>switchMode(mode)},mode)));
    const panel=el('aside',{class:'is-tools'},el('strong',{},'Level '+lvl+' · '+ranks[lvl-1]+' · '+gems(w)+' 💎'),tabs);
    if(s.mode==='Build') {
      const tray=el('div',{class:'is-tray'});
      for(const [id,[name,color]] of Object.entries(materials)) {
        if(materials[id][4]>lvl) continue;
        tray.append(el('button',{'aria-pressed':String(s.tool===id),onclick:()=>{s.tool=id;switchMode('Build');}},
          el('i',{style:'background:'+color}),name));
      }
      panel.append(el('p',{},'Pick a block, then tap a square to stack it. Rotate to reach hidden squares.'),tray,
        el('div',{class:'is-row'},el('button',{'aria-pressed':String(s.tool==='erase'),onclick:()=>{s.tool='erase';switchMode('Build');}},'Erase'),
          button('Undo',()=>{
            if(!tick(s)) return;
            const prev=s.undo[s.undo.length-1];
            if(!prev) s.message='No more moves to undo.';
            else if(prev[0]===w.pet) s.message='Move your pet first.';
            else {w.board[prev[0]]=prev[1];s.undo.pop();s.message='Move undone.';SND.switch(false);}
            if(tick(s,true)) draw(s);
          })));
      const goal=missions.find((_,i)=>!w.wins.includes(i));
      if(goal) panel.append(el('small',{},'Next goal · '+goal[1]));
    } else if(s.mode==='Explore') {
      panel.append(el('p',{},'Tap a square to walk there. Your pet can climb one block at a time. Trees and water block the way.'),el('b',{},'Visit 8 different squares this session.'));
    } else if(s.mode==='Goals') {
      panel.append(el('small',{},'Each goal earns 1 gem. Every 2 goals unlock new materials. Goals count automatically while building or exploring.'));
      missions.forEach(([name,desc],i)=>panel.append(el('p',{class:w.wins.includes(i)?'is-won':''},el('b',{},(w.wins.includes(i)?'✓ ':'')+name+' · '),desc)));
    } else {
      panel.append(el('p',{},'Trade arcade gems for new skies. Your learning stars stay untouched.'));
      skins.forEach(([title,cost],i)=>{
        const owned=w.skies.includes(i);
        const b=button(title+(owned?(w.sky===i?' ✓':''):' · '+cost+' 💎'),()=>{
          if(!tick(s)) return;
          if(!w.skies.includes(i)) {
            if(gems(w)<cost || !confirm('Unlock '+title+' for '+cost+' gems?')) return;
            s.label=title+' sky';w.skies.push(i);
          }
          w.sky=i;if(tick(s,true)) {SND.equip();render(s);}
        });
        b.disabled=!owned && gems(w)<cost;panel.append(b);
      });
    }
    const map=el('div',{class:'is-board'},s.canvas,el('div',{class:'is-row'},s.info,
      button(s.flat?'3D view':'Top view',e=>{s.flat=!s.flat;e.currentTarget.textContent=s.flat?'3D view':'Top view';draw(s);}),
      button('↻ Rotate',()=>{s.angle=(s.angle+1)%4;draw(s);SND.switch(true);})),s.note);
    root().replaceChildren(el('div',{class:'bar'},button('Ⅱ Pause',()=>pause()),el('h1',{},'Pet Island'),s.clock),
      el('div',{class:'is-layout'},map,panel));
    draw(s);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && session?.runner) session.runner.freeze();
    else if(document.hidden && session) pause();
    else if(!document.hidden && location.hash==='#arcade') { updateHeader();lobby(); }
  });
  window.addEventListener('pagehide',()=>{if(session) pause();});
  if(!AppStore.sandbox) window.addEventListener('storage',event=>{
    if(event.key==='learningPlayground.rewards.v1') {
      updateHeader();
      if(location.hash==='#arcade') lobby();
    }
  });
  function testing(action,amount=10) {
    if(!AppStore.sandbox || session) throw Error('Pause the test island first.');
    const w=load(Rewards.arcade.day);
    if(action==='reset') w.used=0;
    if(action==='gems' && [10,100,500,1000].includes(amount)) w.testGems=(w.testGems||0)+amount;
    if(action==='modes') w.testModes=!w.testModes;
    if(action==='materials') w.testAll=!w.testAll;
    if(action==='unlimited') w.testTime=!w.testTime;
    if(action==='expire') {w.testTime=false;w.used=allowance(Rewards.arcade);}
    if(action) {GemShop.record(w,baseGems(w),'Developer test gems');AppStore.setItem(key,JSON.stringify(w));}
    return {gems:gems(w),modes:!!w.testModes,all:!!w.testAll,time:unlimited(w),left:time(allowance(Rewards.arcade)-w.used)};
  }
  return {testing,open,leave,pause,badges,dashBadges};
})();
