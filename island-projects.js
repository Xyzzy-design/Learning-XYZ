'use strict';
// Only the active island lives at the original board/pet/sky keys. Switching
// swaps layouts and never copies the shared wallet, timer or achievements.
const IslandProjects=(()=>{
  const slotCost=100;
  const finds=[
    [3,'🐚','Coral shell'],[6,'🦋','Blue butterfly'],[10,'🪶','Owl feather'],
    [15,'💎','Hidden gem'],[21,'🗝️','Golden key'],[28,'📦','Treasure chest'],
    [36,'🦚','Rare peacock feather'],[48,'🦄','Rare moonstone']
  ];
  // A tile string is a bottom-to-top stack. A dot leaves that tile alone.
  const plans=[
    ['Wooden bridge',1,1,'Build four wooden spans between stone banks.',['s w w w w s']],
    ['Flower garden',4,1,'Mirror the flowers and trees across the lantern.',['t f t','f l f','t f t']],
    ['Swimming pool',2,1,'Fill a 6 × 4 rectangle. Six groups of four make 24 tiles.',Array(4).fill('p p p p p p')],
    ['Little cottage',3,2,'Give the door a window on each side and a wood porch.',['vr dr vr','w w w']],
    ['Playground',2,2,'Make a sandpit with four brick posts and a stepping path.',['bb a a bb','a w w a','bb a a bb']],
    ['Lighthouse',3,2,'Alternate brick and stone. Finish with glass and a roof.',['s bsbsbvr s','a a a']],
    ['Treehouse',4,3,'Build on wood trunks, then add steps and leafy trees.',['t wwvr wwdr wwvr t','. . ww . .','. . w . .']],
    ['Secret maze',1,3,'Grass marks the winding path. Walk between the double stone walls.',[
      'g ss ss ss ss','g g g g ss','ss ss ss g ss','ss g g g ss','ss g ss ss ss']],
    ['Royal castle',3,4,'Raise four matching towers around a courtyard.',['bbbr bb bb bbbr','bb g g bb','bbbr dr dr bbbr']],
    ['Dragon fortress',5,4,'Guard a magic keep with a moat and bridge.',[
      'p p p p p','p ssmr bb ssmr p','p bb mmm bb p','p ssmr dr ssmr p','p p pw p p']]
  ].map(([name,rank,stars,hint,rows],id)=>{
    const tiles=rows.map(row=>row.split(' '));
    return {id,name,rank,stars,hint,tiles,width:tiles[0].length,height:tiles.length};
  });
  function targets(board,id,start) {
    const p=plans[id],n=Math.sqrt(board.length);
    if(!p || !Number.isInteger(start) || start<0 || start%n+p.width>n || Math.floor(start/n)+p.height>n) return [];
    const result=[];
    p.tiles.forEach((row,y)=>row.forEach((want,x)=>{
      if(want==='.') return;
      const i=start+x+y*n,now=board[i];
      result.push({i,now,want,next:want.startsWith(now)?want[now.length]:'erase'});
    }));
    return result;
  }
  function suggest(w,id) {
    let best=null,score=-1;
    for(let start=0;start<w.board.length;start++) {
      const cells=targets(w.board,id,start);
      if(!cells.length || cells.some(c=>c.next==='erase'||c.i===w.pet)) continue;
      const progress=cells.reduce((sum,c)=>sum+c.now.length,0);
      if(progress>score && cells.some(c=>c.next)) {best={id,start};score=progress;}
    }
    return best;
  }
  const layout=w=>({name:w.name,board:w.board.slice(),pet:w.pet,sky:w.sky,guide:w.guide?{...w.guide}:null});
  const slots=w=>w.third?3:w.wins.length>=4?2:1;
  const validName=name=>typeof name==='string' && name.trim() && name.length<=24;
  function prepare(w,valid) {
    w.name??='My island';w.others??=[];w.explored??=[];
    w.land??=Math.sqrt(w.board.length);
    if(![8,10,12,14,16].includes(w.land) || !Array.isArray(w.others) || w.others.length>=slots(w) ||
      (w.third!==undefined && typeof w.third!=='boolean') ||
      !Array.isArray(w.explored) || new Set(w.explored).size!==w.explored.length ||
      !w.explored.every(i=>Number.isInteger(i)&&i>=0&&i<256)) throw Error('Invalid island collection');
    const names=new Set();
    for(const place of [w,...w.others]) {
      if(!place || !validName(place.name) || names.has(place.name) || !valid(place) ||
        place.board.length>w.land*w.land || !w.skies.includes(place.sky) ||
        (place.guide!=null && (!Number.isInteger(place.guide.id) || !targets(place.board,place.guide.id,place.guide.start).length))) throw Error('Invalid layout');
      names.add(place.name);
    }
  }
  function manage(w,action,index,name,balance) {
    const places=[w,...w.others],source=places[index];
    if(!source) throw Error('Choose an island.');
    if(['rename','copy','create'].includes(action)) {
      if(!validName(name)) throw Error('Choose a name up to 24 characters.');
      name=name.trim();
      if(places.some(p=>p.name===name && !(action==='rename' && source===p))) throw Error('Choose a different island name.');
    }
    if(action==='rename') source.name=name;
    else if(action==='visit' && index>0) {
      const previous=layout(w);
      Object.assign(w,layout(source));w.others[index-1]=previous;
    } else if(action==='delete' && index>0) w.others.splice(index-1,1);
    else if(action==='copy'||action==='create') {
      if(places.length>=slots(w)) {
        if(places.length!==2 || w.third || balance<slotCost) throw Error('No available island slot.');
        w.third=true;
      }
      w.others.push(action==='copy'?{...layout(source),name}:{name,board:Array(64).fill(''),pet:27,sky:0,guide:null});
    } else throw Error('Switch islands before removing your current home.');
  }
  // Use centered coordinates so expanding or cloning cannot award a find twice.
  function discover(w) {
    if(w.explored.length>=finds.at(-1)[0]) return;
    const n=Math.sqrt(w.board.length),pad=(16-n)/2;
    const i=(Math.floor(w.pet/n)+pad)*16+w.pet%n+pad;
    if(w.explored.includes(i)) return;
    w.explored.push(i);
    return finds.find(([count])=>count===w.explored.length);
  }
  const treasures=w=>finds.filter(([at])=>w.explored.length>=at);
  return {slotCost,slots,layout,prepare,manage,targets,suggest,plans,finds,discover,treasures};
})();
