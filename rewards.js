'use strict';
// Subject earnings, pet spending and arcade purchases stay authoritative. This journal owns only
// bonuses, wishes and the last totals observed, all saved in one storage write.
const Rewards = (() => {
  const KEY = 'learningPlayground.rewards.v1';
  const sources = ['Math','English','Science','Computer Science','Number Jig'];
  const limit = 500;
  const natural = n => Number.isSafeInteger(n) && n >= 0;
  let state, ready = false, issue = '', filter = 'All', page = 0;
  function dates(now) {
    const key = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    const monday = new Date(now);
    monday.setDate(monday.getDate() - (monday.getDay()+6)%7);
    return {day:key(now),week:key(monday)};
  }
  // Older subject bundles may not yet export their badge lists. Defer just
  // that group's new awards until its provider returns. Never clear paid IDs.
  const providers = {
    math: () => typeof mathChallenges === 'function' ? mathChallenges() : null,
    coding: () => CodingSubject.challenges?.(),
    jig: () => PuzzleJig.challenges?.()
  };
  const unavailable = new Set();
  function completedBadges(group) {
    try {
      const goals = providers[group]();
      if (!Array.isArray(goals)) throw Error('Missing badge list');
      const complete = goals.filter(g => typeof g?.name === 'string' && natural(g.goal) &&
        g.goal > 0 && g.count === g.goal).map(g => g.name);
      unavailable.delete(group);
      return complete;
    } catch (error) {
      if (!unavailable.has(group)) console.warn('Postponing badge rewards for ' + group, error);
      unavailable.add(group);
      return [];
    }
  }
  function fresh() {
    return {version:1, totals:sources.map(()=>0), spent:0, bonus:0, awards:[], wishes:[],
      day:'', week:'', today:0, days:0, rows:[], earlier:[0,0,0]};
  }
  function read() {
    const raw = AppStore.getItem(KEY);
    if (raw === null) return null;
    const r = JSON.parse(raw);
    if (r?.version !== 1 || !Array.isArray(r.totals) || r.totals.length !== sources.length ||
        !Array.isArray(r.earlier) || r.earlier.length !== 3 ||
        ![...r.totals,...r.earlier,r.spent,r.bonus,r.today,r.days].every(natural) ||
        ![r.day,r.week].every(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) ||
        ![r.awards,r.wishes].every(a=>Array.isArray(a) && a.every(s=>typeof s==='string')) ||
        !Array.isArray(r.rows) || !r.rows.every(row=>Array.isArray(row) && natural(row[0]) &&
          ['Practice','Bonus','Spent'].includes(row[1]) && typeof row[2]==='string' && natural(row[3]))) throw Error('Invalid rewards');
    // Legacy wallets have no arcade purchases. Ownership and payment share
    // the same storage write so a failed save cannot leave a partial charge.
    if (r.arcade !== undefined) {
      const a = r.arcade;
      if (!a || !natural(a.packs) || !natural(a.today) || a.today>2 || a.today>a.packs ||
          ['island','dash'].some(k=>a[k]!==undefined && typeof a[k]!=='boolean') ||
          a.day!==r.day || !natural(arcadeCost(r)) || r.spent<arcadeCost(r)) throw Error('Invalid rewards');
    }
    const sums = r.earlier.slice();
    for (const [,kind,,value] of r.rows) sums[['Practice','Bonus','Spent'].indexOf(kind)] += value;
    if (sums[0] !== r.totals.reduce((a,b)=>a+b,0) || sums[1] !== r.bonus || sums[2] !== r.spent ||
        !sums.every(natural) || !natural(sums[0]+sums[1])) throw Error('Unbalanced star records');
    return r;
  }
  function write(next) {
    AppStore.setItem(KEY,JSON.stringify(next));
    state = next;
  }
  function blocked(error) {
    if (error.name === 'QuotaExceededError') issue = 'This browser is out of storage. Free some space, then open My stars again.';
    else if (error.name === 'SecurityError') issue = 'Allow this site to save progress, then reopen My stars.';
    else if (error instanceof SyntaxError || ['Invalid rewards','Unbalanced star records'].includes(error.message))
      issue = 'The saved star history is incomplete or inconsistent. Purchases are paused. Keep your current data and check your progress backup.';
    else issue = 'Could not update your stars. Open My stars to retry or reload this page.';
    console.warn('Star update failed', error.name, error.message);
    $('#storageNote').textContent = issue;
  }
  function append(next,stamp,kind,label,amount) {
    next.rows.unshift([stamp,kind,label,amount]);
    if (next.rows.length>limit) {
      const [,type,,value]=next.rows.pop();
      next.earlier[['Practice','Bonus','Spent'].indexOf(type)]+=value;
    }
  }
  function arcadeCost(wallet) {
    const previous=AppStore.sandbox ? (wallet?.testPast || 0) : 0;
    if(!wallet?.arcade) return previous;
    const a=wallet.arcade;
    // Every pre-Dash arcade record represents an island purchase.
    const island=a.island!==false && !(AppStore.sandbox && a.free);
    const dash=a.dash && !(AppStore.sandbox && a.freeDash);
    return previous+(island?150:0)+(dash?150:0)+30*a.packs;
  }
  async function buyArcade(extension,expectedDay,expectedPacks,game='island') {
    if(!['island','dash'].includes(game)) return 'Unknown game.';
    if (!navigator.locks?.request) return 'Safe purchases require a browser with Web Locks.';
    try {
      return await navigator.locks.request(AppStore.sandbox?'ollie.test.pet':'learningPlayground.pet.v1.write',()=>{
        Pet.refresh();
        sync();
        const balance=Pet.availableStars;
        if (!state || issue || balance===null) return 'Check your star balance before buying.';
        if (state.day!==expectedDay || state.day!==dates(new Date()).day ||
            (state.arcade?.today || 0)!==expectedPacks) return 'Your playtime changed. Check it again.';
        const owned=state.arcade && (game==='dash'?state.arcade.dash:state.arcade.island!==false);
        if (extension ? (!owned || expectedPacks>=2) : owned) return 'This purchase is already covered.';
        const cost=extension?30:150;
        if (balance<cost) return 'Keep practicing to earn more stars.';
        const next=read();
        if (JSON.stringify(next)!==JSON.stringify(state)) return 'Your balance changed. Please try again.';
        if (extension) { next.arcade.today++; next.arcade.packs++; }
        else {
          next.arcade ||= {day:next.day,today:0,packs:0,island:false};
          next.arcade[game]=true;
        }
        next.spent+=cost;
        append(next,Date.now(),'Spent',extension?'Arcade · 5 extra minutes':(game==='dash'?'Dragon Dash':'Pet Island')+' · permanent unlock',cost);
        write(next);
        return '';
      });
    } catch { return 'Could not confirm the purchase. Check My stars before trying again.'; }
  }
  function adventure(r) {
    const day=dates(new Date()).day;
    const goal=Math.min(5,Math.max(1,Number(typeof S==='undefined'?1:S.level)||1));
    const trail=r?.day===day ? r.trail || [] : [];
    const steps=[0,3,4].map(i=>({label:sources[i],count:trail[i]||0}));
    const badges=(r?.awards||[]).filter(a=>a.startsWith('trail/'));
    const trophies=(r?.awards||[]).filter(a=>a.startsWith('aurora/'));
    return {steps,goal,trophies,legendaryWon:trophies.includes('aurora/'+day),complete:steps.filter(s=>s.count>=goal).length>=2,
      won:badges.includes('trail/'+day),badges};
  }
  function sync(purchase, now = new Date()) {
    if (!ready) return;
    let celebration = '', paid = 0, opening = false;
    try {
      const totals = practiceTotals();
      if (!totals || !Pet.readable) return;
      const pet = Pet.state;
      const stored = read(), next = stored || fresh();
      const spent = (pet?.spent || 0) + arcadeCost(next);
      const {day,week} = dates(now);
      // Never post negative earnings from a stale tab or pay out a day twice.
      if (totals.some((n,i)=>n < next.totals[i]) || spent < next.spent) {
        issue = 'Progress changed elsewhere. Reload to refresh your star balance before shopping.';
        $('#storageNote').textContent = issue;
        return;
      }
      opening = !stored;
      let dirty = opening;
      const add = (kind,label,amount,initial=false) => {
        if (!amount) return;
        dirty = true;
        append(next,initial?0:now.getTime(),kind,label,amount);
      };
      const pay = (label,amount) => {
        next.bonus += amount;
        paid += amount;
        add('Bonus',label,amount);
      };
      if (day > next.day) {
        dirty = true;
        next.day = day; next.today = 0; next.trail = [];
        if (next.arcade) { next.arcade.today=0; next.arcade.day=day; }
        if (week > next.week) { next.week = week; next.days = 0; }
      }
      const before = next.today;
      totals.forEach((n,i)=>{
        const delta = n - next.totals[i];
        const activity = (i===0 && typeof S!=='undefined' && S.lastPractice) || (i===3 && CodingSubject.state?.lastPractice) || sources[i];
        add('Practice', stored ? activity : sources[i],delta,!stored);
        if (stored && day === next.day) {
          next.today += delta;
          if(delta) {
            next.trail ||= [];
            next.trail[i]=(next.trail[i] || 0)+delta;
          }
        }
      });
      const hunt=adventure(next);
      if(pet?.growth>=500 && hunt.steps.every(step=>step.count>=hunt.goal) && !hunt.legendaryWon && day===next.day) {
        next.awards.push('aurora/'+day);
        pay('Aurora quest',5);
        celebration='Aurora trophy!';
      }
      if (pet && hunt.complete && day===next.day && !next.awards.includes('trail/'+day)) {
        next.awards.push('trail/'+day);
        pay('Pet treasure',5);
        celebration='Pet treasure!';
      }
      next.totals = totals;
      add('Spent',purchase || 'Pet spending',spent-next.spent,!stored);
      next.spent = spent;
      if (before < 10 && next.today >= 10) {
        pay('Daily challenge',3);
        if (++next.days === 4) pay('Weekly challenge',15);
      }
      for (const group of Object.keys(providers)) {
        for (const name of completedBadges(group)) {
          const id = group + '/' + name;
          if (!next.awards.includes(id)) {
            next.awards.push(id);
            pay(name,10);
          }
        }
      }
      if(typeof Coach!=='undefined') {
        const bonuses=Coach.milestones();
        for(const badge of Coach.badges()) {
          if(badge.count===badge.goal) bonuses.push(['achievement/'+badge.name,badge.name,10]);
        }
        for(const [id,label,amount] of bonuses) {
          if(next.awards.includes(id)) continue;
          next.awards.push(id);
          pay(label,amount);
          celebration ||= label;
        }
      }
      const owned = pet ? [...pet.inventory.outfits,...pet.inventory.decor] : [];
      const keep = next.wishes.filter(id=>!owned.includes(id));
      if (keep.length !== next.wishes.length) { next.wishes = keep; dirty = true; }
      if (dirty) write(next);
      else state = next;
      if (issue) {
        if ($('#storageNote').textContent === issue) $('#storageNote').textContent = '';
        issue = '';
      }
    } catch (error) { blocked(error); return; }
    // A notification failure must never invalidate a successful save.
    if (paid && !opening) {
      try { toast('🎁 '+(celebration || 'Bonus!')+' +'+paid+' stars'); SND.badge(); }
      catch (error) { console.warn('Bonus notification unavailable',error); }
    }
  }
  function toggle(id, pin = false) {
    if (issue || !state) return;
    try {
      const next = read();
      const saved = next.wishes.includes(id);
      next.wishes = next.wishes.filter(key=>key!==id);
      if (pin) next.wishes.unshift(id);
      else if (!saved) next.wishes.push(id);
      write(next);
    } catch (error) { blocked(error); }
  }
  function animate(delta) {
    if (!delta || !document.body.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = $('#hdrStars').getBoundingClientRect();
    const tag = el('span',{class:'star-float','aria-hidden':'true',style:'left:'+box.left+'px;top:'+box.bottom+'px'},(delta>0?'+':'')+delta+' ⭐');
    document.body.append(tag);
    const animation = tag.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(32px)'}],950);
    animation.onfinish = animation.oncancel = ()=>tag.remove();
  }
  function history(root) {
    const kinds = ['All','Practice','Bonus','Spent'];
    const rows = state.rows.filter(row=>filter==='All' || row[1]===filter);
    const pages = Math.max(1,Math.ceil(rows.length/10));
    page = Math.min(page,pages-1);
    const change = (kind,index,focus) => {
      filter=kind; page=index; history(root);
      root.querySelector(focus)?.focus({preventScroll:true});
    };
    const line = ([stamp,kind,label,amount]) => el('li',{class:kind==='Spent'?'debit':''},
      el('span',{},el('strong',{},label),el('small',{},kind+' · '+(stamp ? new Date(stamp).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}) : 'Before this update'))),
      el('b',{},(kind==='Spent'?'−':'+')+amount+' ⭐'));
    const earlier = state.earlier.map((amount,i)=>amount && (filter==='All'||filter===kinds[i+1]) ?
      el('p',{},'Older '+kinds[i+1].toLowerCase()+' total · '+amount+' ⭐') : null);
    root.replaceChildren(el('h3',{tabindex:'-1'},'Star history'),
      el('div',{class:'star-filters'},...kinds.map(k=>el('button',{type:'button','aria-pressed':String(k===filter),
        onclick:()=>change(k,0,'[aria-pressed=true]')},k))),
      rows.length ? el('ul',{},...rows.slice(page*10,page*10+10).map(line)) : el('p',{},'No entries yet.'),
      pages>1 ? el('div',{class:'star-filters'},
        page ? el('button',{onclick:()=>change(filter,page-1,'h3')},'← Newer') : null,
        el('span',{},(page+1)+' / '+pages),
        page+1<pages ? el('button',{onclick:()=>change(filter,page+1,'h3')},'Older →') : null) : '',
      ...earlier.filter(Boolean),el('small',{},'The latest 500 entries stay here. Older amounts count toward your totals.'));
  }
  function open() {
    updateHeader();
    const dialog = el('dialog',{class:'star-wallet','aria-labelledby':'wallet-title'});
    const close = () => dialog.close();
    dialog.addEventListener('close',()=>{
      dialog.remove();
      if ($('#pet').classList.contains('active')) Pet.refreshWishes();
    });
    const go = path => {
      close(); navigate(path);
    };
    dialog.append(el('div',{class:'wallet-title'},el('h2',{id:'wallet-title'},'⭐ My stars'),
      el('button',{type:'button',onclick:close},'Close')));
    const available = Pet.availableStars;
    if (available === null || !state || issue) {
      dialog.append(el('p',{class:'pet-warning'},issue || 'Stars unavailable. Check your saved progress and reload.'));
    } else {
      const earned = state.totals.reduce((a,b)=>a+b,0)+state.bonus;
      const metric = (label,n) => el('div',{},el('strong',{},n.toLocaleString()),el('span',{},label));
      const goal = (title,text,count,target,value) => el('article',{},
        el('strong',{},title),el('p',{},text),el('progress',{value:Math.min(count,target),max:target,'aria-label':title}),
        el('b',{},Math.min(count,target)+' / '+target+' · '+(count>=target?'✓ Earned ':'')+'+'+value+' ⭐'));
      const shop = () => go('pet/shop');
      const wishes = el('section',{class:'star-wishes'});
      function renderWishes() {
        wishes.replaceChildren(el('h3',{},'My wish list'),
          ...state.wishes.map((id,index)=>{
            const item = Pet.shopItem(id);
            if (!item) return null;
            const left = Math.max(0,item.price - available);
            return el('article',{},el('div',{},el('strong',{},(index===0?'🎯 Saving for · ':'') +item.icon+' '+item.label+' · '+item.price+' ⭐'),
              el('progress',{max:item.price,value:Math.min(item.price,available),'aria-label':item.label}),
              el('small',{},left ? left+' more stars to go' : 'Ready to buy!')),
              index ? el('button',{onclick:()=>{toggle(id,true);renderWishes();}},'Make goal') : null,
              el('button',{'aria-label':'Remove '+item.label,onclick:()=>{toggle(id);renderWishes();}},'Remove'));
          }),
          issue ? el('p',{role:'alert'},issue) : null,
          el('p',{},state.wishes.length?'Each wish uses your current balance. Stars are only spent when you buy.':'Tap ♡ in the pet shop to save an outfit or decoration.'),
          el('button',{onclick:shop},Pet.state?'Visit pet shop →':'Choose a pet →'));
      }
      renderWishes();
      const log = el('section',{class:'star-log'});
      filter='All'; page=0; history(log);
      dialog.append(el('div',{class:'star-metrics'},metric('Available',available),metric('Lifetime earned',earned),metric('Spent',state.spent)),
        el('p',{},(earned-state.bonus).toLocaleString()+' practice stars + '+state.bonus.toLocaleString()+' bonus stars'),
        el('h3',{},'Learning challenges'),
        el('div',{class:'star-goals'},goal('☀️ Today','Earn 10 practice stars.',state.today,10,3),
          goal('📅 This week','Meet the daily goal on 4 days.',state.days,4,15)),
        el('small',{},'Bonuses arrive automatically. Days reset at local midnight and weeks start on Monday.'),
        unavailable.size ? el('small',{role:'status'},'Some badge rewards are waiting for updated activities. Your stars are still available.') : null,
        el('h3',{},'Badge rewards · '+state.awards.filter(id=>/^(math|coding|jig|achievement)\//.test(id)).length+' / 18'),
        el('p',{},'Each advanced badge earns 10 bonus stars once. Earn your first badge in Math, Coding or Number Jig to unlock that group’s free pet accessory.'),
        el('div',{class:'star-prizes'},...Pet.prizes().map(item=>el('button',{onclick:()=>go(item.group==='coding'?'coding/trophies':'math/trophies')},
          item.icon+' '+item.label,el('small',{},item.subject+' · '+(unlocked(item.group)?'Unlocked ✓':'See badges →'))))),
        wishes,log);
    }
    document.body.append(dialog); dialog.showModal();
  }
  function testChange(action,amount) {
    if(!AppStore.sandbox || !state || issue) throw Error('Test wallet unavailable.');
    const next=read();
    if(action==='stars' && [100,500,1000].includes(amount)) {
      next.bonus+=amount;
      append(next,Date.now(),'Bonus','Developer test stars',amount);
    } else if(['lock','unlock','lockDash','unlockDash'].includes(action)) {
      const dash=action.endsWith('Dash'),game=dash?'dash':'island',free=dash?'freeDash':'free';
      const enable=action.startsWith('unlock');
      if((dash?Rewards.arcade.dash:Rewards.arcade.owned)===enable) return;
      next.arcade ||= {day:next.day,today:0,packs:0,island:false};
      if(!enable && !next.arcade[free]) next.testPast=(next.testPast||0)+150;
      next.arcade[game]=enable;
      next.arcade[free]=enable;
    } else if(action==='reset' && next.arcade) next.arcade.today=0;
    else return;
    write(next);
  }
  function unlocked(group) { return !!state?.awards.some(id=>id.startsWith(group+'/')); }
  return {
    init(){ready=true;sync();},
    testChange,sync,open,toggle,unlocked,animate,buyArcade,
    get arcadeSpent(){return arcadeCost(state);},
    get arcade(){return {owned:!!state?.arcade && state.arcade.island!==false,dash:!!state?.arcade?.dash,day:state?.day,extra:state?.arcade?.today||0};},
    wished:id=>!!state?.wishes.includes(id),
    get adventure(){return adventure(state);},
    get progress(){return state && !issue ? {today:state.today,days:state.days} : null;},
    get target(){return state?.wishes[0];},
    get bonus(){return issue ? null : state?.bonus || 0;},
    get issue(){return issue;}
  };
})();
