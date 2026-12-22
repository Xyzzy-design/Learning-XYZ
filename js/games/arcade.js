'use strict';
const Arcade = (() => {
  const key='learningPlayground.island.v1';
  const lock=AppStore.sandbox?'ollie.test.island':'learningPlayground.island.play';
  const sizes=[8,10,12,14,16];
  const expansions=[{rank:3,cost:0},{rank:5,cost:0},{rank:5,cost:100},{rank:5,cost:200}];
  const widthOf=board=>Math.sqrt(board.length);
  const tier=w=>sizes.indexOf(widthOf(w.board));
  const landCost=w=>expansions.slice(0,sizes.indexOf(w.land)).reduce((total,e)=>total+e.cost,0);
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
  const grids=new Map();
  function gridFor(board) {
    const side=widthOf(board);
    if(!grids.has(side)) {
      const indexes=Array.from(board.keys());
      const x=i=>i%side, y=i=>Math.floor(i/side);
      const order=indexes.slice().sort((a,b)=>x(a)+y(a)-x(b)-y(b));
      function rotate(i,turns) {
        while(turns-->0) i=side-1-y(i)+side*x(i);
        return i;
      }
      const neighbors=i=>[i+1,i-1,i+side,i-side].filter(j=>j>=0 && j<side*side && Math.abs(x(i)-x(j))<=1);
      grids.set(side,{side,x,y,indexes,order,rotate,neighbors});
    }
    return grids.get(side);
  }
  const top=s=>s.slice(-1);
  const level=w=>AppStore.sandbox && w.testAll ? 5 : Math.min(5,1+Math.floor(w.wins.length/2));
  const baseGems=w=>w.wins.length+IslandProjects.treasures(w).length-landCost(w)-(w.third?IslandProjects.slotCost:0)+(w.dash?.gems||0)+(AppStore.sandbox?w.testGems||0:0)-w.skies.reduce((n,i)=>n+skins[i][1],0);
  const gems=w=>GemShop.balance(w,baseGems(w));
  const allowance=a=>(10+a.extra*5)*60000;
  const matches=(c,width,height,fn)=>{
    const {indexes,x,y,side}=gridFor(c);
    return indexes.some(i=>x(i)+width<=side && y(i)+height<=side &&
      Array.from({length:width*height},(_,j)=>i+j%width+side*Math.floor(j/width)).every((at,j)=>fn(c[at],j,at)));
  };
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
  // Keep the original eight IDs and their Master Builder trophy intact.
  const strip=(c,tiles)=>matches(c,tiles.length,1,(s,j)=>s===tiles[j]);
  missions.push(
    ['Area expert','Fill a rectangle 6 across and 4 down with water.',c=>matches(c,6,4,s=>s==='p')],
    ['Courtyard','Surround a 2 × 2 grass lawn with a one-block stone fence (12 stones).',c=>matches(c,4,4,(s,j)=>s===([5,6,9,10].includes(j)?'g':'s'))],
    ['Repeating pattern','Repeat wood, stone, grass twice from left to right.',c=>strip(c,'wsgwsg')],
    ['Staircase','Stack stone 1, 2, 3 and 4 high from left to right.',c=>strip(c,['s','ss','sss','ssss'])],
    ['Twin towers','Build two four-brick towers separated by one sand tile.',c=>strip(c,['bbbb','a','bbbb'])],
    ['Fractions','Color a 4 × 2 rectangle with four sand and four grass squares in checkerboard order, sand first.',c=>matches(c,4,2,(s,j)=>s===((j%2)^(j>=4)?'g':'a'))],
    ['Reflection','Mirror glass, door and roof around a lantern in one row.',c=>strip(c,'vdrlrdv')],
    ['Tiny village','Place three roofed doors with grass in between.',c=>strip(c,['dr','g','dr','g','dr'])],
    ['Trail finder','Walk on 20 different squares in one visit.',(_,visited)=>visited.size>=20],
    ['Maze runner','Complete the maze plan and walk through its ten grass squares in one visit.',(board,visited)=>{
      const maze=IslandProjects.plans[7];
      return matches(board,maze.width,maze.height,(s,j,i)=>s===maze.tiles[Math.floor(j/maze.width)][j%maze.width] && (s!=='g'||visited.has(i)));
    }]
  );
  const planStart=missions.length;
  for(const p of IslandProjects.plans) missions.push([p.name,p.hint,(board,visited,w)=>{
    if(w.guide?.id!==p.id) return false;
    return IslandProjects.targets(board,p.id,w.guide.start).every(c=>c.now===c.want);
  }]);
  function finishGuide(s) {
    const {w}=s;
    if(!w.guide || !missions[planStart+w.guide.id][2](w.board,s.visited,w)) return false;
    w.guide=null;
    s.message=(s.message?s.message+' · ':'')+'Blueprint complete!';
    return true;
  }
  function validLayout(place,w) {
    return Number.isInteger(place.pet) && Array.isArray(place.board) && tier(place)>=0 &&
      place.pet>=0 && place.pet<place.board.length && place.board.every(s=>typeof s==='string' && s.length<=8 && (
        [...s].every(k=>Object.hasOwn(materials,k)) ||
        ((s.length===1 || s==='pI') && GemShop.byTile[top(s)] && w.shop?.owned?.[top(s)])));
  }
  function nextExpansion(w) {
    const offer=expansions[tier(w)];
    return offer && w.land>widthOf(w.board)?{rank:1,cost:0}:offer;
  }
  const unlimited=w=>!!(AppStore.sandbox && w.testTime);
  function fresh(day) {
    return {version:1,day,used:0,board:Array(64).fill(''),wins:[],pet:27,skies:[0],sky:0};
  }
  function load(day) {
    const raw=AppStore.getItem(key);
    const w=raw===null?fresh(day):JSON.parse(raw);
    const subset=(a,n)=>Array.isArray(a) && new Set(a).size===a.length && a.every(i=>Number.isInteger(i)&&i>=0&&i<n);
    if(w?.version!==1 || typeof w.day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(w.day) ||
       !Number.isInteger(w.used) || w.used<0 || w.used>1200000 || !validLayout(w,w) ||
       !subset(w.wins,missions.length) || !subset(w.skies,skins.length) ||
       !w.skies.includes(0) || !w.skies.includes(w.sky)) throw Error('Invalid island');
    if(w.dash!==undefined && !['gems','meters','best'].every(k=>Number.isSafeInteger(w.dash?.[k]) && w.dash[k]>=0)) throw Error('Invalid running record');
    IslandProjects.prepare(w,place=>validLayout(place,w));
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
      challenge('Master Builder','🏝️','Finish the original eight island goals.',won.filter(i=>i<8).length,8)
    ];
  }
  // Breadth-first walk. A pond needs a bridge and high ledges need steps.
  function route(board,from,to) {
    const {neighbors}=gridFor(board);
    const queue=[[from]], seen=new Set([from]);
    for(const path of queue) {
      const i=path[path.length-1];
      if(i===to) return path.slice(1);
      for(const j of neighbors(i)) {
        if(seen.has(j)) continue;
        const tile=top(board[j]);
        if(tile && ('ptlf'.includes(tile) || (GemShop.byTile[tile] && tile!=='I'))) continue;
        if(Math.abs(height(board[i])-height(board[j]))>1) continue;
        seen.add(j);queue.push([...path,j]);
      }
    }
    return null;
  }
  const height=s=>s.length-(s.startsWith('p')?1:0);
  // All SVG markup comes from fixed artwork, numeric coordinates and validated block IDs.
  // Artwork is shared by the shop and the map. Tile coordinates are centered
  // at the foot of the object, in the same units as the basic island blocks.
  const decorArt={
    A:'<path fill="#ac5841" d="M-29-13L0-23 29-13 24 1 0 11-24 1Z"/><path fill="#6da747" d="M-29-13L0-24 29-13 0-3Z"/>'+
      [-19,-9,0,10,19].map((x,i)=>'<g transform="translate('+x+' '+(-22-i%2*9)+')"><path stroke="#217248" stroke-width="3" d="M0 0V13"/><path fill="'+['#ff626c','#ffd441','#f96cbf'][i%3]+'" d="M-7-6L0-1 7-6Q7 12 0 9Q-7 10-7-6"/></g>').join(''),
    B:'<path stroke="#543d48" stroke-width="5" d="M-23-35V-2M20-28V6M-14-10V7"/><path fill="#bc633c" d="M-27-39L26-29V-14L-27-24Z"/><path d="M-24-33L23-24M-24-27L23-18" stroke="#ffd292" stroke-width="3"/><path d="M-28-20L26-10 16-2-33-12Z" fill="#f5ad4f" stroke="#99432a" stroke-width="3"/>',
    C:'<ellipse rx="30" ry="12" fill="#58779d"/><ellipse cy="-6" rx="30" ry="12" fill="#52ddff" stroke="#b6e6fb" stroke-width="4"/><path fill="#507baa" d="M-8-5L-5-30 5-30 8-5Z"/><ellipse cy="-29" rx="17" ry="7" fill="#69d8fb" stroke="#d0faff" stroke-width="3"/><path class="decor-water" stroke="#e5ffff" fill="none" stroke-width="3" stroke-linecap="round" d="M0-29Q-9-69-14-35M0-29Q9-69 14-35M-13-27Q-25-32-23-7M13-27Q25-32 23-7"/>',
    D:'<path d="M-9 0H9M0 0V-67M-16-62H16" stroke="#493c60" stroke-linecap="round" stroke-width="5"/><circle class="decor-glow" cy="-40" r="30" fill="#ffe789" opacity=".5"/><path d="M-15-52H15L11-23H-11Z" fill="#ffe675" stroke="#bc4550" stroke-width="4"/><path fill="#ed5666" d="M-21-52L0-67 21-52Z"/><path stroke="#fe9532" stroke-width="3" d="M0-53V-23"/>',
    E:'<ellipse rx="30" ry="14" fill="#2982af" stroke="#829374" stroke-width="4"/><ellipse cy="-3" rx="28" ry="11" fill="#61d7ed"/><g class="decor-fish"><path fill="#ff792a" d="M-10-8L-3-5Q6-12 12-4Q6 3-3-2L-10 0Z"/><circle cx="7" cy="-5" r="1.5" fill="#54291b"/></g><ellipse cx="-15" cy="-10" rx="8" ry="4" fill="#438e4d"/><circle cx="-14" cy="-13" r="4" fill="#ff9ed2"/>',
    F:'<path d="M-28 0L-16-49M-16-3V-49M-24-15H-16M-21-28H-16" fill="none" stroke="#4d56ad" stroke-width="5"/><path d="M-19-49Q-7-51 1-22T28 3" fill="none" stroke="#d64a49" stroke-width="17" stroke-linecap="round"/><path d="M-19-52Q-7-54 1-25T28 0" fill="none" stroke="#ffbd40" stroke-width="9" stroke-linecap="round"/>',
    G:'<path d="M0 2V-48M0-26L-18-45M0-18L19-40" stroke="#825343" stroke-width="7"/><g fill="#f8809e"><circle cx="-15" cy="-43" r="19"/><circle cx="15" cy="-43" r="19"/><circle cy="-57" r="20"/></g><g fill="#ffbbd3"><circle cx="-16" cy="-51" r="15"/><circle cx="15" cy="-51" r="15"/><circle cy="-63" r="15"/></g><path class="decor-glow" stroke="white" stroke-width="4" stroke-linecap="round" d="M-18-50h2M5-64h2M12-45h2"/>',
    H:'<path fill="#efad55" d="M-25-26L0-51 25-26V2H-25Z"/><path d="M-29-24L0-53 29-24" fill="none" stroke="#d94e57" stroke-width="9" stroke-linejoin="round"/><path fill="#753f49" d="M-12 2V-11A12 12 0 0 1 12-11V2Z"/><path d="M0-26Q-14-36-6-38Q-2-39 0-35Q5-42 9-35Q10-32 0-26" fill="#fffbdb"/>',
    I:['#ff5879','#ffae42','#ffdf55','#59c978','#409fed','#9563d9'].map((color,i)=>'<path transform="translate(0 '+(i*3-14)+')" d="M-30 0Q0-38 30 0" stroke="'+color+'" stroke-width="5" fill="none"/>').join(''),
    J:'<path fill="#b1a1ff" stroke="#6c56a9" stroke-width="2" d="M-28 2V-43H-12V-59H12V-43H28V2Z"/><path fill="#774d98" d="M-9 2V-10A9 9 0 0 1 9-10V2Z"/><path fill="#e34c80" d="M-33-43L-20-61-7-43ZM-16-59L0-80 16-59ZM7-43L20-61 33-43Z"/><path stroke="#fff8bc" stroke-width="5" d="M-19-33V-24M19-33V-24M0-48V-37"/>'
  };
  function decorPreview(id) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 220 130');
    svg.setAttribute('class','is-scene decor-preview');
    svg.setAttribute('aria-label',GemShop.byTile[id].name);
    svg.innerHTML='<circle cx="177" cy="26" r="15" fill="#fff4ad"/><g transform="translate(110 91)"><ellipse cy="14" rx="67" ry="15" fill="#2497ab"/><path d="M-69 0L0-22 69 0V9L0 31-69 9Z" fill="#ad7145"/><path d="M-69 0L0-22 69 0 0 22Z" fill="#9dde69"/>'+decorArt[id]+'</g>';
    return svg;
  }
  function cube(k) {
    if(decorArt[k]) return decorArt[k];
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
  function scene(w,angle) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const {side,order,rotate,x,y}=gridFor(w.board);
    svg.setAttribute('class','is-scene sky'+w.sky);
    svg.setAttribute('aria-label','Pet Island');
    const pet=Pet.portrait('')?.getAttribute('src') || 'assets/images/pets/pet-owl.svg';
    const base=Math.max(139, ...order.map(j=>{
      const stack=w.board[rotate(j,4-angle)];
      return height(stack)*21+66-16*(x(j)+y(j));
    }));
    const offset=base, width=560+(side-8)*66, depth=base+321+(side-8)*32;
    svg.setAttribute('viewBox','0 0 '+width+' '+depth);
    let art='<circle cx="469" cy="105" r="33" fill="#fff4b1"/>';
    for(const [cx,cy] of [[90,103],[364,75],[501,150]]) art+='<path transform="translate('+cx+' '+cy+')" d="M-44 0a14 14 0 0 1 17-18 23 23 0 0 1 43-3A19 19 0 0 1 42 0Z" fill="white" opacity=".78"/>';
    art+='<path d="M0 166Q90 155 180 166T360 166T560 166V600H0Z" fill="#29bad1" opacity=".42"/>';
    for(let n=0;n<39;n++) art+='<path d="M'+(n*137%550)+' '+(185+n*37%274)+'q6 4 12 0t12 0" fill="none" stroke="#fff9" stroke-width="2"/>';
    art='<g transform="scale('+width/560+' '+depth/460+')">'+art+'</g>';
    for(const j of order) {
      const i=rotate(j,4-angle),stack=w.board[i];
      const dx=width/2+33*(x(j)-y(j)),dy=offset+16*(x(j)+y(j));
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
    return scene(w,0);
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
  function libraryHeader(title,w) {
    return el('div',{class:'bar'},button('← Arcade',()=>navigate('arcade')),el('h1',{},title),el('strong',{},gems(w)+' 💎'));
  }
  function islands(w) {
    const places=[w,...w.others],snapshot=AppStore.getItem(key);
    const paid=places.length===2 && !w.third;
    const full=places.length>=IslandProjects.slots(w) && !paid;
    const status=el('p',{role:'status',class:'is-status'});
    async function commit(action,index,name) {
      try {
        if(!navigator.locks?.request) throw Error('Web Locks are needed to edit islands safely.');
        await released;
        await navigator.locks.request(lock,{ifAvailable:true},held=>{
          if(!held || snapshot!==AppStore.getItem(key)) throw Error('Islands changed. Reopen My islands and try again.');
          if(location.hash!=='#arcade/islands') return;
          const next=load(Rewards.arcade.day);
          IslandProjects.manage(next,action,index,name,gems(next));
          saveWorld({w:next,snapshot,label:'Third island slot'});
          if(action==='visit') navigate('arcade/island');
          else { SND.equip();islands(next); }
        });
      } catch(e) {status.textContent=e.message;}
    }
    function ask(action,index=0) {
      const place=places[index],remove=action==='delete';
      const verb={rename:'Rename',create:'Create',copy:'Duplicate',delete:'Delete'}[action];
      const purchase=paid && ['create','copy'].includes(action);
      const field=el('input',{maxlength:24,required:'required',autocomplete:'off','aria-label':'Island name'});
      if(action==='rename') field.value=place.name;
      if(action==='copy') field.value=(place.name.slice(0,17)+' copy');
      const dialog=el('dialog',{class:'is-naming','aria-label':verb+' island'});
      const warning=el('small',{role:'alert'});
      dialog.append(el('form',{onsubmit:e=>{
        e.preventDefault();
        const name=field.value.trim();
        if(remove && name!==place.name) {warning.textContent='Enter the exact island name.';return;}
        if(!remove && (!name || places.some(p=>p.name===name && !(action==='rename'&&place===p)))) {
          warning.textContent='Please pick a different name.';return;
        }
        dialog.close();commit(action,index,name);
      }},el('h2',{},verb+' island'),
        el('label',{},remove?'This permanently deletes the layout. Type “'+place.name+'” to confirm.':'Island name',field),
        purchase?el('p',{},'Unlock a permanent third slot for '+IslandProjects.slotCost+' 💎. Deleting an island keeps the slot.'):null,
        warning,el('div',{class:'is-row'},button('Cancel',()=>dialog.close()),el('button',{type:'submit',class:'is-primary'},verb+(purchase?' · '+IslandProjects.slotCost+' 💎':'')))));
      dialog.onclose=()=>dialog.remove();root().append(dialog);dialog.showModal();field.select();
    }
    const add=button('＋ New island'+(paid?' · '+IslandProjects.slotCost+' 💎':''),()=>ask('create'),'is-primary');
    add.disabled=full || (paid && gems(w)<IslandProjects.slotCost);
    root().replaceChildren(libraryHeader('My islands',w),status,
      el('div',{class:'dash-summary'},el('strong',{},places.length+' / 3 islands'),add,
        el('small',{},full && places.length===1?'Finish 4 goals to unlock a second island.':
          'Each island has its own buildings, pet location and sky. Purchases, land unlocks, goals and arcade time are shared.')),
      el('div',{class:'is-shelf'},...places.map((p,i)=>{
        const copy=button('Duplicate',()=>ask('copy',i));copy.disabled=add.disabled;
        return el('article',{class:'is-book-card'},scene(p,0),el('h2',{},p.name),
          el('small',{},(i?'':'Current island · ')+widthOf(p.board)+' × '+widthOf(p.board)+' · '+skins[p.sky][0]),
          button('Visit →',()=>i?commit('visit',i):navigate('arcade/island'),'is-primary'),
          el('div',{class:'is-row'},button('Rename',()=>ask('rename',i)),copy,i?button('Delete',()=>ask('delete',i)):null));
      })));
    focusHeading();
  }
  function advanced(w) {
    if(!w) {
      try {w=load(Rewards.arcade.day);} catch {return [];}
    }
    const mastered=id=>Coach.mastery(id).length===4;
    return [
      challenge('Master Architect','🏰','Complete every blueprint.',w.wins.filter(i=>i>=planStart).length,IslandProjects.plans.length),
      challenge('Ultimate Collector','🌈','Own all Gem Shop items.',Object.keys(w.shop.owned).length,GemShop.catalog.length),
      challenge('Dragon Dash Champion','🐉','Travel 5,000 m in a single run.',w.dash?.best||0,5000),
      challenge('Treasure Explorer','🗺️','Discover every island treasure.',IslandProjects.treasures(w).length,IslandProjects.finds.length),
      challenge('Gem Millionaire','💎','Collect a million gems in Dragon Dash.',w.dash?.gems||0,1000000),
      challenge('Master of Both Subjects','🧠','Master all four levels of one skill in each subject.',
        Number(Object.keys(GAMES).some(id=>id!=='mix' && mastered(id)))+Number(Object.keys(CodingSubject.activities).some(mastered)),2)
    ];
  }
  function book(w) {
    const pet=Pet.state,groups=[];
    for(const [kind,catalog] of Object.entries(Pet.catalog())) {
      groups.push([kind==='outfits'?'Pet outfits':'Pet room',Object.entries(catalog).map(([id,p])=>[p.icon,p.label,pet?.inventory[kind].includes(id)])]);
    }
    for(const [slot,title] of [['trail','Dash trails'],['jump','Jump effects'],['land','Landing effects'],['island','Island decorations']]) {
      groups.push([title,GemShop.catalog.filter(p=>p.slot===slot).map(p=>[p.icon,p.name,w.shop.owned[p.id]])]);
    }
    groups.unshift(['Treasure hunt',IslandProjects.finds.map(([at,icon,name])=>[icon,name,w.explored.length>=at,at+' squares'])]);
    groups.push(['Island skies',skins.map(([title],i)=>[['🌊','🌅','🌌'][i],title,w.skies.includes(i)])]);
    const pages=groups.map(([title,items])=>el('section',{class:'is-book-card'},
      el('h2',{},title+' · '+items.filter(i=>i[2]).length+'/'+items.length),
      el('div',{class:'is-stamps'},...items.map(([icon,name,got,hint])=>el('div',{class:got?'found':'missing'},
        el('span',{},icon),el('small',{},name),el('small',{},got?'✓ Collected':hint||'Locked'))))));
    root().replaceChildren(libraryHeader('Collection book',w),
      el('div',{class:'dash-summary'},el('strong',{},w.explored.length+' / 48 squares explored'),
        button('Gem Shop →',()=>navigate('arcade/shop')),button('Pet shop →',()=>navigate('pet/shop')),
        el('small',{},'Walk to new squares in Explore to uncover treasures. Matching positions on other islands count once.')),
      el('div',{class:'is-shelf'},...pages),advancedPanel('Advanced trophies',advanced(w)));
    focusHeading();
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
      account.owned?button('🏝 My islands',()=>navigate('arcade/islands')):null,
      button('📖 Collection book',()=>navigate('arcade/book')),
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
    card('island','Pet Island',account.owned,account.owned?scene(w,0):sample(),
      'Stack blocks, build a cottage and take '+(Pet.state?.name||'Ollie')+' exploring.',w.name+' · '+w.wins.length+' / '+missions.length+' goals');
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
    clearInterval(s.roamer);clearInterval(s.ticker);clearInterval(s.walk);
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
    if(path==='arcade/book'||path==='arcade/islands') {
      try {
        const w=load(Rewards.arcade.day);
        if(path==='arcade/book') book(w);
        else if(Rewards.arcade.owned) islands(w);
        else lobby('Unlock Pet Island to manage islands.');
      } catch {lobby('Could not open your collection.');}
      return;
    }
    if(path==='arcade/shop' || path==='arcade/shop/island') {
      try {
        const world=load(Rewards.arcade.day);
        GemShop.showShop(root(),world,async (product,action)=>{
          if(!navigator.locks?.request) throw Error('Safe purchases require Web Locks.');
          await released;
          return navigator.locks.request(lock,{ifAvailable:true},held=>{
            if(!held) throw Error('Pause your game in the other tab first.');
            const snapshot=AppStore.getItem(key);
            const latest=load(Rewards.arcade.day);
            if(JSON.stringify(latest.shop.wishes)!==JSON.stringify(world.shop.wishes) || latest.shop.balance!==world.shop.balance || JSON.stringify(latest.shop.gear)!==JSON.stringify(world.shop.gear)) {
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
            tool:'w',angle:0,undo:[],redo:[],zoom:1,panX:0,panY:0,mode:'Build',walk:null,focus:w.pet};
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
          } else {
            s.lastEdit=performance.now();
            s.roamer=setInterval(()=>wander(s),14000);
            render(s);
          }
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
      if(!w.wins.includes(i) && test(w.board,s.visited,w)) {
        w.wins.push(i);earned.push(name);
      }
    });
    if(!earned.length) return finishGuide(s);
    s.label='Island · '+earned.join(' + ');
    s.message=earned.join(' + ')+' ✓  +'+earned.length+' 💎'+(level(w)>before?' · New level! '+ranks[level(w)-1]:'');
    finishGuide(s);SND.win();return true;
  }
  function plansPanel(s,panel,switchMode) {
    const w=s.w;
    const select=el('select',{'aria-label':'Blueprint'},...IslandProjects.plans.map(p=>
      el('option',{value:p.id},(w.wins.includes(planStart+p.id)?'✓ ':'')+p.name)));
    select.value=String(s.choice??w.guide?.id??0);
    const card=el('div',{class:'is-project'});
    function preview() {
      const p=IslandProjects.plans[+select.value];
      s.choice=p.id;
      const model={board:Array(64).fill(''),sky:w.sky,pet:-1};
      const start=Math.floor((8-p.width)/2)+8*Math.floor((8-p.height)/2);
      for(const c of IslandProjects.targets(model.board,p.id,start)) model.board[c.i]=c.want;
      const locked=level(w)<p.rank;
      const startButton=button(locked?'Unlock at level '+p.rank:'Show guide →',()=>{
        if(!tick(s)) return;
        const guide=IslandProjects.suggest(w,p.id);
        if(!guide) {
          s.note.textContent='Clear a '+p.width+' × '+p.height+' area or move your pet in Explore.';
          return;
        }
        w.guide=guide;s.tool='w';
        s.flat=true;s.angle=0;s.panX=s.panY=0;s.zoom=1;
        if(tick(s,true)) switchMode('Build');
      },'is-primary');
      startButton.disabled=locked;
      card.replaceChildren(el('strong',{},'⭐'.repeat(p.stars)+' · '+p.width+' × '+p.height),
        scene(model,0),el('p',{},p.hint),startButton,
        el('small',{},w.wins.includes(planStart+p.id)?'Completed · Free to build again':'Earn 1 💎 the first time. Your guide saves with this island.'));
    }
    select.onchange=preview;preview();
    panel.append(el('strong',{},'Choose a blueprint'),select,card);
  }
  function guideOverlay(s,map) {
    const {w}=s;
    if(!w.guide || s.mode!=='Build') return;
    const {id,start}=w.guide,p=IslandProjects.plans[id];
    const cells=IslandProjects.targets(w.board,id,start);
    const open=cells.filter(c=>c.next),first=open[0];
    const label=first?.next==='erase'?'Erase':materials[first?.next]?.[0];
    let total=0,done=0;
    for(const c of cells) {
      total+=c.want.length;
      done+=c.next==='erase'?0:c.now.length;
      const tile=map.querySelector('[data-cell="'+c.i+'"]');
      tile.classList.add(!c.next?'is-done':c===first?'is-next':'is-guide');
      if(c.next && s.flat && c.i!==w.pet) tile.replaceChildren(el('b',{},c.next==='erase'?'−':materials[c.next][0].slice(0,2)));
    }
    s.guideBox.replaceChildren(el('strong',{},p.name+' · '+done+'/'+total),
      el('progress',{max:total,value:done,'aria-label':'Blueprint progress'}),
      el('small',{},first?.i===w.pet?'Move your pet in Explore first.':
        'Tap the gold square for '+label+'. Each tap adds or removes one block.'),
      el('div',{class:'is-row'},button('Hint',()=>{s.note.textContent=p.hint;}),
        button('Free build',()=>{w.guide=null;if(tick(s,true)) render(s);})));
  }
  function guidedBuild(s,tiles) {
    const {w}=s;
    const cells=IslandProjects.targets(w.board,w.guide.id,w.guide.start);
    const changes=[];
    for(const i of new Set(tiles)) {
      const cell=cells.find(c=>c.i===i);
      if(!cell?.next || i===w.pet) continue;
      const {now,next}=cell;
      changes.push([i,now,next==='erase'?now.slice(0,-1):now+next]);
    }
    s.focus=tiles.at(-1);
    if(!changes.length) {s.message='Tap a highlighted square, or choose Free build.';draw(s);return;}
    s.message="";applyChanges(s,changes,s.focus);
  }
  function wander(s) {
    const {w}=s;
    if(s.resting || !w.roam || session!==s || s.mode!=='Build' || w.guide || s.drawing || s.source!=null ||
        s.pan || s.zoom>1 || performance.now()-s.lastEdit<12000 || document.hidden) return;
    const {neighbors}=gridFor(w.board);
    const interesting=i=>GemShop.byTile[top(w.board[i])];
    const destinations=w.board.map((_,i)=>i).filter(interesting)
      .map(i=>({i,...visit(w,i)})).filter(v=>v.steps && v.i!==s.lastVisit);
    const target=destinations.sort((a,b)=>a.steps.length-b.steps.length)[0];
    if(target && !target.steps.length) {
      s.lastVisit=target.i;
      play(s,target.motion,target.i);
      return;
    }
    const options=neighbors(w.pet).filter(i=>!w.board[i]);
    const next=target?.steps[0]??options[Math.floor(Math.random()*options.length)];
    if(next==null) return;
    w.pet=next;
    if(tick(s,true)) {
      if(target?.steps.length===1) {s.lastVisit=target.i;play(s,target.motion,target.i);}
      else if(Math.random()<.3) play(s,'nap');
      else {s.message=(Pet.state?.name||'Ollie')+' is exploring.';draw(s);}
    }
  }
  function plan(s) {
    const {indexes,rotate,side}=gridFor(s.w.board);
    const grid=el('div',{class:'is-plan',style:'--side:'+side});
    for(const j of indexes) {
      const i=rotate(j,4-s.angle),stack=s.w.board[i],k=top(stack);
      const tile=el('span',{'data-cell':i,style:'background:'+(materials[k]?.[1]||'#c5eb96'),
        title:(GemShop.byTile[k]?.name||materials[k]?.[0]||'Ground')+' · '+stack.length});
      if(i===s.w.pet) tile.append(Pet.portrait('')||el('img',{src:'assets/images/pets/pet-owl.svg',alt:''}));
      else if(GemShop.byTile[k]) tile.append(GemShop.byTile[k].icon);
      else if(stack) tile.append(el('b',{},materials[k][0].slice(0,2)),el('small',{},stack.length));
      grid.append(tile);
    }
    return grid;
  }
  function draw(s) {
    const {x,y}=gridFor(s.w.board);
    const svg=s.flat?plan(s):scene(s.w,s.angle);
    const target=svg.querySelector('[data-cell="'+s.focus+'"]');
    target.classList.add('is-cursor');
    if(s.source!=null) svg.querySelector('[data-cell="'+s.source+'"]').classList.add('is-picked');
    guideOverlay(s,svg);
    s.canvas.replaceChildren(svg);
    transform(s);
    if(s.mode==='Build') {
      s.undoButton.disabled=!s.undo.length;
      s.redoButton.disabled=!s.redo.length;
    }
    s.note.textContent=s.message||'';
    const stack=s.w.board[s.focus];
    s.info.textContent=(x(s.focus)+1)+', '+(y(s.focus)+1)+' · '+(GemShop.byTile[top(stack)]?.name||materials[top(stack)]?.[0]||'Ground')+' · '+stack.length+'/8';
  }
  const reactions={
    sniff:['🌷','These smell so sweet!'],rest:['💚','What a cozy spot to sit!'],
    splash:['💦','Splish, splash!'],dance:['🎵','Dance with me!'],watch:['🐟','Look at that little fish!'],
    slide:['✨','Wheee! Let’s slide again!'],nap:['💤','Time for a little snooze.'],
    cross:['🌈','I can skip over the rainbow!'],royal:['👑','Welcome to my castle!'],
    ball:['⚽','Catch! Your turn!'],hello:['❤️','Hi, friend!']
  };
  const basicPlay={t:'rest',p:'splash',f:'sniff',l:'dance',r:'nap',m:'royal'};
  function visit(w,i) {
    const tile=top(w.board[i]),motion=GemShop.byTile[tile]?.motion || basicPlay[tile];
    // Pick the shortest reachable approach. The pet never stands inside a
    // solid object, even when a temporary animation shows it using a slide.
    const targets=motion && tile!=='I'?gridFor(w.board).neighbors(i):[i];
    const paths=targets.map(to=>route(w.board,w.pet,to)).filter(Boolean);
    return {motion,steps:paths.sort((a,b)=>a.length-b.length)[0]};
  }
  function play(s,motion,target=s.w.pet) {
    clearInterval(s.walk);
    const pet=Pet.state,species=pet?.species||'owl';
    const [icon,line]=reactions[motion];
    const greeting={cat:'Purr! Let’s play!',dragon:'Roar! Ready to fly?',owl:'Hoot hoot! What can we discover?'};
    s.message=(pet?.name||'Ollie')+' · '+icon+' '+(motion==='hello'?greeting[species]:line);
    s.focus=target;
    draw(s);
    const map=s.canvas.firstElementChild;
    const find=i=>map.querySelector('[data-cell="'+i+'"]');
    const object=find(target),tile=find(s.w.pet);
    object.classList.add('is-playing');
    const buddy=s.flat?tile.querySelector('img'):tile.querySelector('.is-pet');
    if(!s.flat) {
      // Lift above the scenery only while playing. Saved coordinates stay put.
      const location=tile.getAttribute('transform');
      const group=document.createElementNS(map.namespaceURI,'g');
      group.setAttribute('transform',location);
      group.setAttribute('pointer-events','none');
      group.append(buddy);map.append(group);
      const symbol=document.createElementNS(map.namespaceURI,'text');
      symbol.textContent=icon;symbol.setAttribute('x',-10);symbol.setAttribute('y',-64);
      symbol.setAttribute('font-size',23);symbol.setAttribute('class','is-emote');
      buddy.append(symbol);
      if(['slide','rest','nap'].includes(motion) && GemShop.byTile[top(s.w.board[target])]) {
        const a=tile.transform.baseVal.getItem(0).matrix,b=object.transform.baseVal.getItem(0).matrix;
        buddy.style.setProperty('--to-x',(b.e-a.e)+'px');
        buddy.style.setProperty('--to-y',(b.f-a.f+21*height(s.w.board[s.w.pet]))+'px');
      }
    }
    buddy.classList.add('pet-act',motion);
    if(motion==='dance') phrase([523,659,784,659,880],.14,.2,'triangle',.08);
    else if(motion==='nap') phrase([392,330,262],.22,.4,'sine',.06);
    else SND[species]();
  }
  function edit(s,i) {
    if(!tick(s)) return;
    s.focus=i;s.message='';
    const w=s.w;
    if(s.mode==='Explore') {
      clearInterval(s.walk);
      const {steps,motion}=visit(w,i);
      if(!steps) {s.message='Try a clear path. Use wood over water or steps up high walls.';draw(s);return;}
      if(!steps.length) {play(s,motion||'hello',i);return;}
      s.walk=setInterval(()=>{
        if(s.resting) return;
        if(!tick(s)) return;
        w.pet=steps.shift();s.visited.add(w.pet);
        if(!steps.length) clearInterval(s.walk);
        const near=gridFor(w.board).neighbors(w.pet).map(i=>top(w.board[i]||''));
        const reaction=near.includes('f')?'Those flowers smell lovely!':near.includes('t')?'A shady spot!':w.board[w.pet]==='pw'?'Across the bridge!':'Keep walking!';
        s.message=s.visited.size+' squares explored · '+reaction;
        const find=IslandProjects.discover(w);
        const next=IslandProjects.finds.find(([at])=>w.explored.length<at);
        if(s.hunt && next) s.hunt.textContent='🔎 '+w.explored.length+' / '+next[0]+' unique squares';
        const won=complete(s);
        if(find) {
          s.message=(won?s.message+' · ':'')+find[1]+' Found '+find[2]+'! +1 💎';
          s.label=(won?s.label+' + ':'Treasure · ')+find[2];
          SND.equip();
        }
        if(!tick(s,true)) return;
        if(won || find) render(s);
        if(!steps.length && motion) {
          const award=won||find?s.message:'';
          play(s,motion,i);
          if(award) s.note.textContent=award+' · '+s.message;
        } else if(!won && !find) {SND.place(s.visited.size);draw(s);}
      },300);
      return;
    }
    if(s.mode!=='Build') { s.message='Choose Build or Explore to use the map.';draw(s);return; }
    build(s,[i]);
  }
  // Each undo entry is one complete gesture, including both ends of a move.
  function build(s,tiles) {
    if(!tick(s) || s.mode!=='Build' || !tiles.length) return;
    s.lastEdit=performance.now();
    if(s.w.guide) return guidedBuild(s,tiles);
    const {w,tool}=s,changes=[];
    const first=tiles[0],last=tiles[tiles.length-1];
    s.focus=last;s.message='';
    if(GemShop.byTile[tool] && !w.shop.owned[tool]) return;
    if(tool==='move') {
      const from=first===last ? (s.source ?? first) : first;
      if(from===w.pet || last===w.pet) s.message='Move your pet first.';
      else if(!w.board[from]) s.message='Pick a stack to move.';
      else if(from===last) {
        s.source=s.source==null?from:null;
        s.message=s.source==null?'Move canceled.':'Now tap an empty square.';
      } else if(w.board[last]) s.message='Choose an empty square.';
      else {
        changes.push([from,w.board[from],''],[last,'',w.board[from]]);
        s.source=null;
      }
    } else for(const i of new Set(tiles)) {
      const stack=w.board[i];
      if(i===w.pet) s.message='Use Explore to move your pet first.';
      else if(tool==='erase' && !stack) s.message='This square is already clear.';
      else if(tool!=='erase' && stack.length>=8) s.message='That’s the tallest stack!';
      else if(tool!=='erase' && GemShop.byTile[top(stack)]) s.message='Move or erase the decoration first.';
      else if(GemShop.byTile[tool] && stack && !(tool==='I' && stack==='p')) s.message='Choose an empty square.';
      else if(tool==='p' && stack) s.message='Place water on an empty square.';
      else if(tool!=='erase' && stack && 'tflr'.includes(top(stack))) s.message='Remove the decoration or roof before building higher.';
      else if(tool!=='erase' && top(stack)==='p' && tool!=='w' && tool!=='I') s.message='Add wood to build a bridge over water.';
      else changes.push([i,stack,tool==='erase'?stack.slice(0,-1):stack+tool]);
    }
    if(!changes.length) {draw(s);return;}
    s.message=tool==='move'?'Stack moved.':tiles.length>1?changes.length+' squares changed.':'';
    applyChanges(s,changes,last);
  }
  function applyChanges(s,changes,last) {
    const {w}=s;
    for(const [i,,after] of changes) w.board[i]=after;
    s.undo.push(changes);if(s.undo.length>60) s.undo.shift();
    s.redo.length=0;
    const won=complete(s);
    if(!tick(s,true)) return;
    if(won) {
      render(s);
      if(s.message.includes('Blueprint complete!') && s.canvas) {
        const pet=s.canvas.querySelector('.is-pet,img');
        pet?.classList.add('pet-act','dance');
        confetti();
      }
    } else {SND.place(w.board[last].length);draw(s);}
  }
  function replay(s,redo) {
    if(!tick(s)) return;
    const src=redo?s.redo:s.undo, dest=redo?s.undo:s.redo;
    const changes=src.at(-1);
    if(!changes) return;
    if(changes.some(([i])=>i===s.w.pet)) {s.message='Move your pet first.';draw(s);return;}
    s.source=null;
    for(const change of changes) s.w.board[change[0]]=change[redo?2:1];
    dest.push(src.pop());
    s.message=redo?'Redone.':'Undone.';
    const won=s.w.guide && complete(s);
    if(tick(s,true)) {SND.switch(false);if(won) render(s);else draw(s);}
  }
  function expand(s) {
    const {w}=s,n=widthOf(w.board),offer=nextExpansion(w);
    if(!offer || level(w)<offer.rank || gems(w)<offer.cost || !tick(s)) return;
    const size=n+2,title=size+' × '+size;
    if(!confirm('Grow your island to '+title+(offer.cost?' for '+offer.cost+' 💎':' for free')+'? Your buildings stay in place. Expansion is permanent.')) return;
    if(!tick(s)) return;
    const center=i=>(Math.floor(i/n)+1)*size+(i%n)+1;
    const board=Array(size*size).fill('');
    w.board.forEach((stack,i)=>{board[center(i)]=stack;});
    w.land=Math.max(w.land,size);
    if(w.guide) w.guide.start=center(w.guide.start);
    w.board=board;w.pet=center(w.pet);s.focus=center(s.focus);s.source=null;
    s.visited=new Set([...s.visited].map(center));
    for(const entry of [...s.undo,...s.redo]) for(const change of entry) change[0]=center(change[0]);
    s.label='Island expansion · '+title;
    s.pan=false;s.zoom=1;s.panX=s.panY=0;s.message='More room to build! Your island is now '+title+'.';
    if(tick(s,true)) {SND.win();render(s);}
  }
  function transform(s) {
    const clamp=(value,length)=>{
      const edge=length*(s.zoom-1)/2;
      return Math.max(-edge,Math.min(edge,value));
    };
    s.panX=clamp(s.panX,s.canvas.clientWidth);
    s.panY=clamp(s.panY,s.canvas.clientHeight);
    s.canvas.firstElementChild.style.transform='translate('+s.panX+'px,'+s.panY+'px) scale('+s.zoom+')';
    if(s.zoom===1) {
      if(s.pan) s.note.textContent='';
      s.pan=false;
      s.panButton.setAttribute('aria-pressed','false');
    }
    s.panButton.disabled=s.zoom===1;
    s.fit.textContent='Fit · '+Math.round(s.zoom*100)+'%';
  }
  function zoomBy(s,ratio,x=0,y=0,dx=0,dy=0) {
    const old=s.zoom;
    s.zoom=Math.min(4,Math.max(1,old*ratio));
    s.panX=x+dx-(x-s.panX)*s.zoom/old;
    s.panY=y+dy-(y-s.panY)*s.zoom/old;
    transform(s);
  }
  // Defer changes until release. A second finger cancels the paint preview
  // and turns the entire gesture into a camera movement.
  function gestures(s) {
    const map=s.canvas,points=new Map(),stroke=new Set();
    let camera=false,previous,first,last,highlight;
    const point=e=>({x:e.clientX,y:e.clientY});
    const pair=()=>{
      const [a,b]=points.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
    };
    function clear() {
      map.querySelectorAll('.is-paint').forEach(tile=>tile.classList.remove('is-paint'));
      stroke.clear();first=last=highlight=null;
    }
    function sample(x,y) {
      const tile=document.elementFromPoint(x,y)?.closest('[data-cell]');
      if(!tile || !map.contains(tile)) {
        if(s.tool==='move') last=null;
        return;
      }
      const i=Number(tile.dataset.cell);
      first??=i;last=i;
      if(s.mode!=='Build') return;
      if(s.tool==='move') {
        highlight?.classList.remove('is-paint');
        highlight=tile;
      } else stroke.add(i);
      tile.classList.add('is-paint');
    }
    function trace(a,b) {
      const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/5));
      for(let n=1;n<=steps;n++) sample(a.x+(b.x-a.x)*n/steps,a.y+(b.y-a.y)*n/steps);
    }
    map.onpointerdown=e=>{
      if(e.button!==0 || session!==s) return;
      e.preventDefault();
      s.drawing=true;s.lastEdit=performance.now();
      map.focus({preventScroll:true});
      map.setPointerCapture(e.pointerId);
      points.set(e.pointerId,point(e));
      if(points.size>1 || s.pan || e.shiftKey) {
        clear();camera=true;
        if(points.size===2) previous=pair();
      } else sample(e.clientX,e.clientY);
    };
    map.onpointermove=e=>{
      const a=points.get(e.pointerId);
      if(!a) return;
      const b=point(e);
      points.set(e.pointerId,b);
      if(points.size===2) {
        const next=pair(),box=map.getBoundingClientRect();
        zoomBy(s,next.length/previous.length,previous.x-box.left-box.width/2,previous.y-box.top-box.height/2,
          next.x-previous.x,next.y-previous.y);
        previous=next;
      } else if(points.size===1) {
        if(camera) zoomBy(s,1,0,0,b.x-a.x,b.y-a.y);
        else trace(a,b);
      }
    };
    function finish(e) {
      const a=points.get(e.pointerId);
      if(!a) return;
      points.delete(e.pointerId);
      if(e.type!=='pointerup') camera=true;
      if(points.size===2) previous=pair();
      if(points.size) return;
      s.drawing=false;s.lastEdit=performance.now();
      if(!camera && session===s && map===s.canvas) {
        trace(a,point(e));
        if(first!=null && last!=null) {
          if(s.mode!=='Build') edit(s,last);
          else build(s,s.tool==='move'?[first,last]:[...stroke]);
        }
      }
      clear();camera=false;
    }
    map.onpointerup=map.onpointercancel=map.onlostpointercapture=finish;
    map.oncontextmenu=e=>e.preventDefault();
  }
  window.addEventListener('resize',()=>{
    if(session?.canvas?.isConnected) transform(session);
  });
  function render(s) {
    s.drawing=false;s.lastEdit=performance.now();
    const w=s.w,lvl=level(w);
    s.canvas=el('div',{class:'is-map',tabindex:0,role:'application','aria-label':'Island grid. Use arrows to move and Enter to act.',
      onkeydown:e=>{
        const {side,rotate,x,indexes}=gridFor(w.board);
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowDown:side,ArrowUp:-side}[e.key];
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
      clearInterval(s.walk);s.lastEdit=performance.now();s.source=null;s.pan=false;s.mode=mode;s.message='';render(s);
    };
    const tabs=el('div',{class:'is-tabs'},...['Build','Plans','Explore','Goals','Skies'].map(mode=>
      el('button',{'aria-pressed':String(s.mode===mode),onclick:()=>switchMode(mode)},mode)));
    const panel=el('aside',{class:'is-tools'},el('strong',{},'Level '+lvl+' · '+ranks[lvl-1]+' · '+gems(w)+' 💎'),tabs);
    if(s.mode==='Build') {
      const tray=el('div',{class:'is-tray'});
      for(const [id,[name,color]] of Object.entries(materials)) {
        if(materials[id][4]>lvl) continue;
        tray.append(el('button',{'aria-pressed':String(s.tool===id),onclick:()=>{s.tool=id;switchMode('Build');}},
          el('i',{style:'background:'+color}),name));
      }
      const toolButton=(id,name)=>el('button',{'aria-pressed':String(s.tool===id),onclick:()=>{s.tool=id;switchMode('Build');}},name);
      s.undoButton=button('Undo',()=>replay(s,false));
      s.redoButton=button('Redo',()=>replay(s,true));
      const n=widthOf(w.board),offer=nextExpansion(w);
      const land=el('div',{class:'is-land'},el('strong',{},n+' × '+n+' island'));
      if(offer) {
        const locked=lvl<offer.rank;
        const grow=button('Grow to '+(n+2)+' × '+(n+2)+' · '+(locked?'Level '+offer.rank:offer.cost?offer.cost+' 💎':'Free'),()=>expand(s));
        grow.disabled=locked || gems(w)<offer.cost;
        land.append(grow);
      } else land.append(el('small',{},'Largest size'));
      if(w.guide) {
        s.guideBox=el('div',{class:'is-project'});
        panel.append(s.guideBox,el('div',{class:'is-row'},s.undoButton,s.redoButton));
      } else {
      panel.append(land,el('p',{},s.tool==='move'?'Drag a whole stack to an empty square, or tap each in turn.':'Tap to stack or drag to paint. Use two fingers to zoom and pan.'),
        el('div',{class:'is-row is-edit'},toolButton('move','Move'),toolButton('erase','Erase'),s.undoButton,s.redoButton),tray);
      const collection=el('div',{class:'is-tray is-decor'});
      for(const p of GemShop.decor.filter(p=>w.shop.owned[p.id])) {
        const tile=toolButton(p.id,p.name);
        tile.prepend(el('span',{},p.icon));collection.append(tile);
      }
      panel.append(el('div',{class:'is-land'},el('strong',{},'Decorations'),
        button('💎 Gem Shop',()=>navigate('arcade/shop/island'))));
      if(collection.childElementCount) panel.append(collection,el('small',{},'Place on open ground. A rainbow bridge fits on water too. Erase and reuse for free.'));
      const roam=el('input',{type:'checkbox',onchange:e=>{
        w.roam=e.target.checked;s.lastEdit=performance.now();
        if(tick(s,true)) s.note.textContent=w.roam?'Your pet can explore when you stop building.':'Your pet will stay here.';
      }});
      roam.checked=!!w.roam;
      panel.append(el('label',{class:'is-roam'},roam,'Let my pet wander while I build'));
      const goal=missions.find((_,i)=>!w.wins.includes(i));
      if(goal) panel.append(el('small',{},'Next goal · '+goal[1]));
      }
    } else if(s.mode==='Plans') {
      plansPanel(s,panel,switchMode);
    } else if(s.mode==='Explore') {
      const name=Pet.state?.name||'Ollie';
      const next=IslandProjects.finds.find(([at])=>w.explored.length<at);
      panel.append(el('strong',{},'Play with '+name),
        el('div',{class:'is-land'},s.hunt=el('b',{},next?'🔎 '+w.explored.length+' / '+next[0]+' unique squares':'🏆 All treasures found!'),
          button('Book',()=>navigate('arcade/book'))),
        el('small',{},'Walk on new squares to find treasures. Each discovery earns 1 💎.'),
        el('p',{},'Tap your pet to say hello. Tap a tree, flowers, water or a decoration to visit and play. Leave room to walk beside it.'),
        el('div',{class:'is-row'},...[['ball','⚽ Ball'],['dance','🎵 Dance'],['nap','💤 Nap']].map(([id,label])=>
          button(label,()=>{if(tick(s)) play(s,id);}))),
        el('small',{},'Tap clear ground to walk. Your pet can climb one block at a time.'),
        el('b',{},w.wins.includes(7)?'✓ Park walk complete':'Visit 8 different squares this session.'));
    } else if(s.mode==='Goals') {
      panel.append(el('strong',{},w.wins.length+' / '+missions.length+' goals'),
        el('small',{},'Each goal earns 1 gem once across all islands. Every two goals unlock materials up to Level 5.'));
      for(const [title,start,end] of [['First steps',0,8],['Math & exploration',8,planStart],['Blueprints',planStart,missions.length]]) {
        const group=el('details',{class:'is-goals'},el('summary',{},title+' · '+w.wins.filter(i=>i>=start && i<end).length+'/'+(end-start)));
        for(let i=start;i<end;i++) {
          const [name,desc]=missions[i];
          group.append(el('p',{class:w.wins.includes(i)?'is-won':''},el('b',{},(w.wins.includes(i)?'✓ ':'')+name+' · '),desc));
        }
        if(start===planStart) group.append(button('Choose a plan',()=>switchMode('Plans')));
        panel.append(group);
      }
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
    s.fit=button('Fit',()=>{s.zoom=1;s.panX=s.panY=0;transform(s);});
    const zoom=el('div',{class:'is-zoom'},button('−',()=>zoomBy(s,1/1.3)),s.fit,button('+',()=>zoomBy(s,1.3)));
    s.panButton=el('button',{'aria-pressed':String(!!s.pan),onclick:e=>{
      s.pan=!s.pan;e.currentTarget.setAttribute('aria-pressed',String(s.pan));
      s.note.textContent=s.pan?'Drag to pan. Tap Pan again to stop.':'';
    }},'Pan');
    const map=el('div',{class:'is-board'},s.canvas,el('div',{class:'is-row'},zoom,
      s.panButton,button('Center',()=>{s.panX=s.panY=0;transform(s);})),el('div',{class:'is-row'},s.info,
      button(s.flat?'3D view':'Top view',e=>{s.flat=!s.flat;s.panX=s.panY=0;e.currentTarget.textContent=s.flat?'3D view':'Top view';draw(s);}),
      button('↻ Rotate',()=>{s.angle=(s.angle+1)%4;draw(s);SND.switch(true);})),s.note);
    root().replaceChildren(el('div',{class:'bar'},button('Ⅱ Pause',()=>pause()),el('h1',{},w.name==='My island'?'Pet Island':w.name),Guide.tutorial('island'),s.clock),
      el('div',{class:'is-layout'},map,panel));
    draw(s);gestures(s);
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
  function helpPause(){
    const s=session;
    if(!s) return;
    if(s.runner){s.runner.freeze();return;}
    if(!tick(s,true)) return;
    s.resting=true;
    return ()=>{
      if(session!==s) return;
      s.since=s.lastEdit=performance.now();
      s.resting=false;
    };
  }
  return {testing,open,helpPause,advanced,decorPreview,leave,pause,badges,dashBadges};
})();
