'use strict';
const GemShop=(()=>{
  const catalog=[
    ['spark','Sparkle',50,'✨'],['bubble','Bubble',100,'🫧'],['blossom','Cherry Blossom',150,'🌸'],
    ['fire','Fire',250,'🔥'],['ice','Ice Crystal',300,'❄️'],['rainbow','Rainbow',500,'🌈'],
    ['bolt','Lightning',750,'⚡'],['galaxy','Galaxy',1500,'🌌'],
    ['star','Star Jump',100,'⭐','jump'],['cloud','Cloud Jump',150,'☁️','jump'],
    ['comic','Comic Landing',200,'💥','land'],['butterfly','Butterfly Jump',300,'🦋','jump'],
    ['fireworks','Firework Landing',500,'🎆','land'],['portal','Portal Jump',1000,'🌀','jump']
  ].map(([id,name,price,icon,slot='trail'])=>({id,name,price,icon,slot}));
  // The uppercase tile codes are stable save IDs, separate from basic blocks.
  const decor=[
    ['A','Flower bed',5,'🌷','sniff','Smell the sweet flowers!'],
    ['B','Garden bench',10,'🪑','rest','Take a cozy seat.'],
    ['C','Fountain',20,'⛲','splash','Splash in the sparkling water!'],
    ['D','Glow lantern',20,'🏮','dance','Dance in the lantern light!'],
    ['E','Fish pond',30,'🐠','watch','Watch the little fish swim.'],
    ['F','Playground slide',35,'🛝','slide','Zoom down the slide!'],
    ['G','Cherry blossom tree',40,'🌸','rest','Rest under the pink blossoms.'],
    ['H','Pet house',50,'🏡','nap','Curl up for a nap.'],
    ['I','Rainbow bridge',60,'🌈','cross','Skip over the rainbow!'],
    ['J','Mini castle',100,'🏰','royal','Rule the island for a moment!']
  ].map(([id,name,price,icon,motion,detail])=>({id,name,price,icon,motion,detail,slot:'island'}));
  catalog.push(...decor);
  const byTile=Object.fromEntries(decor.map(p=>[p.id,p]));
  const item=id=>catalog.find(i=>i.id===id);
  const slots={trail:'Trail',jump:'Jump',land:'Landing'};
  const natural=n=>Number.isSafeInteger(n)&&n>=0;
  const spent=b=>Object.values(b.owned).reduce((sum,n)=>sum+n,0);
  const balance=(w,base)=>base-(w.shop?spent(w.shop):0);
  // Old worlds track totals, without dates. Install an opening entry once.
  function prepare(w,base) {
    if(!natural(base)) throw Error('Invalid gem total');
    if(w.shop===undefined) w.shop={owned:{},gear:{},carry:0,rows:base?[[0,'Opening balance',base]]:[],balance:base};
    const b=w.shop;
    if(!b || !b.owned || !b.gear || Array.isArray(b.owned) || Array.isArray(b.gear) ||
      typeof b.owned!=='object' || typeof b.gear!=='object' ||
      !Object.entries(b.owned).every(([id,cost])=>item(id)&&natural(cost)&&cost>0) ||
      !Object.entries(b.gear).every(([slot,id])=>Object.hasOwn(slots,slot)&&item(id)?.slot===slot && b.owned[id]) ||
      !natural(b.balance) || b.balance!==balance(w,base) || !natural(b.carry) ||
      !Array.isArray(b.rows) || b.rows.length>150 ||
      !b.rows.every(row=>Array.isArray(row)&&natural(row[0])&&typeof row[1]==='string'&&Number.isSafeInteger(row[2])) ||
      b.rows.reduce((n,row)=>n+row[2],b.carry)!==b.balance) throw Error('Unbalanced gem history');
    if(b.wishes!==undefined && (!Array.isArray(b.wishes)||b.wishes.some(id=>!item(id))||new Set(b.wishes).size!==b.wishes.length)) throw Error('Invalid wish list');
    b.wishes=(b.wishes||[]).filter(id=>!b.owned[id]);
    return b;
  }
  function record(w,base,label,runId) {
    const b=w.shop,now=balance(w,base),amount=now-b.balance;
    if(!natural(now)) throw Error('Insufficient gems');
    if(!amount) return;
    const last=b.rows[0];
    if(runId && last?.[3]===runId && last[1]===label) last[2]+=amount;
    else b.rows.unshift([Date.now(),label,amount,runId]);
    b.balance=now;
    if(b.rows.length>150) b.carry+=b.rows.pop()[2];
  }
  function change(w,id,action) {
    const product=item(id),b=w.shop;
    if(!product) throw Error('Unknown item');
    const {price,slot}=product;
    if(action==='save'||action==='forget') {
      if(b.owned[id]) throw Error('Already collected.');
      b.wishes=b.wishes.filter(i=>i!==id);
      if(action==='save') b.wishes.unshift(id);
      return;
    }
    if(slot==='island' && action!=='buy') throw Error('Use Build to place decorations.');
    if(action==='buy') {
      if(b.owned[id] || b.balance<price) throw Error('Check your latest gem balance.');
      b.owned[id]=price;
      b.wishes=b.wishes.filter(i=>i!==id);
      if(slot==='island') return;
    } else if(!b.owned[id]) throw Error('Unlock this item first.');
    if(action==='remove') delete b.gear[slot];
    else b.gear[slot]=id;
  }
  function showShop(root,w,commit) {
    let tab=location.hash==='#arcade/shop/island'?'Island':'Trails',selected=catalog[0],busy=false;
    const btn=(text,fn,cls='')=>el('button',{type:'button',class:cls,onclick:fn},text);
    const total=el('b'),tabs=el('div',{class:'gem-tabs'}),body=el('div');
    const note=el('div',{role:'status',class:'is-status'});
    const preview=el('div',{class:'gem-preview'}),list=el('div',{class:'gem-list'});
    root.replaceChildren(el('div',{class:'bar'},btn('← Arcade',()=>navigate('arcade')),el('h1',{},'Gem Shop'),total),
      tabs,note,body);
    function filter() {
      if(tab==='Wish list') return w.shop.wishes.map(item);
      if(tab==='Inventory') return catalog.filter(i=>w.shop.owned[i.id]);
      if(tab==='Island') return decor;
      return catalog.filter(i=>tab==='Trails'?i.slot==='trail':['jump','land'].includes(i.slot));
    }
    async function apply(product,action) {
      if(busy) return;
      const {price,name}=product;
      if(action==='buy' && !confirm((product.slot==='island'?'Unlock ':'Buy and equip ')+name+' for '+price+' gems? You’ll have '+(w.shop.balance-price)+' left.')) return;
      busy=true;
      try {
        w=await commit(product,action);
        if(!body.isConnected) return;
        if(action==='save'||action==='forget') {
          note.textContent=name+(action==='save'?' saved to your wish list.':' removed from your wish list.');
          SND.switch(action==='save');render();return;
        }
        if(action==='buy') SND.buy(); else SND.equip();
        note.textContent=name+(product.slot==='island'?' unlocked! Find it in Build.':action==='remove'?' removed.':' equipped!');
        render();
      } catch(e) {note.textContent=e.message;}
      finally {busy=false;}
    }
    function render() {
      const b=w.shop;
      total.textContent=b.balance.toLocaleString()+' 💎';
      tabs.replaceChildren(...['Trails','Effects','Island','Wish list','Inventory','History'].map(name=>{
        const t=btn(name,()=>{tab=name;note.textContent='';render();});
        t.setAttribute('aria-pressed',String(name===tab));return t;
      }));
      if(tab==='History') {
        const log=el('div',{class:'gem-log'});
        for(const [date,name,value] of b.rows) log.append(el('div',{},
          el('span',{},name,el('small',{},date?new Date(date).toLocaleString():'Before the Gem Shop')),
          el('b',{class:value>0?'is-won':''},(value>0?'+':'')+value+' 💎')));
        if(!b.rows.length) log.append('Complete island goals or run Dragon Dash to earn gems.');
        if(b.rows.length===150) log.append(el('small',{},'Earlier balance · '+b.carry+' 💎'));
        body.replaceChildren(log);return;
      }
      const products=filter();
      if(!products.length) {
        body.replaceChildren(el('p',{},tab==='Wish list'?'Tap ♡ on any item to save it here.':'Your collection is empty. Choose a trail or effect to try it on.'));return;
      }
      if(!products.includes(selected)) selected=products[0];
      const {id,slot,price,name,icon}=selected;
      const owned=!!b.owned[id],on=b.gear[slot]===id;
      const action=on?'remove':owned?'equip':'buy';
      if(slot==='island') {
        const locked=!Rewards.arcade.owned;
        const control=btn(owned?'Open Pet Island →':locked?'Unlock Pet Island first':b.balance<price?'Need '+(price-b.balance)+' more 💎':'Unlock · '+price+' 💎',
          ()=>owned?navigate('arcade/island'):apply(selected,'buy'),'is-primary');
        control.disabled=locked || (!owned && b.balance<price);
        preview.replaceChildren(el('strong',{},name),Arcade.decorPreview(id),el('b',{},selected.detail),control,
          el('small',{},'Place as many as you like in Build. Tap one in Explore to play.'));
      } else {
        const control=btn(on?'Take off':owned?'Equip':b.balance<price?'Need '+(price-b.balance)+' more 💎':'Buy & equip · '+price+' 💎',
          ()=>apply(item(id),action),'is-primary');
        control.disabled=!owned && b.balance<price;
        preview.replaceChildren(el('strong',{},icon+' '+name),
          DragonDash.tryOn({...b.gear,[slot]:id},slot),
          el('small',{},slots[slot]+' · Dragon Dash'+(Rewards.arcade.dash?'':' · Game unlock sold separately')),control,
          el('small',{},'Equip one trail, one jump and one landing together.'));
      }
      if(!owned) {
        const saved=b.wishes.includes(id);
        preview.append(btn(saved?'♥ Remove from wish list':'♡ Add to wish list',()=>apply(item(id),saved?'forget':'save')),
          el('progress',{max:price,value:Math.min(price,b.balance),'aria-label':'Saving for '+name}),
          el('small',{},b.balance>=price?'You have enough gems!':b.balance+' / '+price+' gems saved'));
      }
      list.replaceChildren(...products.map(product=>{
        const equipped=b.gear[product.slot]===product.id;
        const tile=btn('',()=>{selected=product;note.textContent='';render();
          list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});});
        tile.dataset.product=product.id;
        tile.setAttribute('aria-pressed',String(product===selected));
        tile.append(el('span',{},product.icon),el('b',{},product.name),
          el('small',{},equipped?'✓ Equipped':b.owned[product.id]?'Owned':product.price+' 💎'));
        return tile;
      }));
      body.replaceChildren(el('div',{class:'gem-layout'},preview,list),
        el('small',{},Object.keys(b.owned).length+' / '+catalog.length+' collected · Earn gems in Dragon Dash and Pet Island. Shop time is free.'));
    }
    render();focusHeading();
  }
  return {decor,byTile,balance,prepare,record,change,showShop,catalog};
})();
