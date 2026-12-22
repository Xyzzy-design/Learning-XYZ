'use strict';
const Pet = (() => {
  const KEY = 'learningPlayground.pet.v1';
  const LOCK = AppStore.sandbox ? 'ollie.test.pet' : 'learningPlayground.pet.v1.write';
  const species = {owl:'Owl', cat:'Cat', dragon:'Dragon'};
  const foods = {
    berry:{label:'Berry bowl', price:5, growth:1, icon:'🫐'},
    feast:{label:'Rainbow snack', price:10, growth:2, icon:'🥕'},
    sushi:{label:'Sushi roll', price:15, growth:3, icon:'🍣'},
    picnic:{label:'Picnic basket', price:20, growth:4, icon:'🧺'},
  };
  const outfits = {
    medal:{label:'Math medal', price:0, icon:'🏅',group:'math',subject:'Math'},
    headphones:{label:'Code headphones',price:0,icon:'🎧',group:'coding',subject:'Coding'},
    scarf:{label:'Cozy scarf', price:5, icon:'🧣'},
    crown:{label:'Star crown', price:8, icon:'👑'},
    bow:{label:'Red bow', price:6, icon:'🎀'},
    hat:{label:'Top hat', price:12, icon:'🎩'},
  };
  const decor = {
    comet:{label:'Puzzle comet',price:0,icon:'☄️',group:'jig',subject:'Number Jig'},
    plant:{label:'Leafy plant', price:4, icon:'🪴'},
    lamp:{label:'Star lamp', price:6, icon:'🌟'},
    flowers:{label:'Spring flowers', price:8, icon:'🌷'},
    castle:{label:'Fairy castle', price:15, icon:'🏰'},
    ferris:{label:'Wonder wheel', price:100, icon:'🎡'},
    galaxy:{label:'Night galaxy', price:250, icon:'🌌'},
  };
  const shopItem = id => Object.hasOwn(outfits,id) ? outfits[id] : Object.hasOwn(decor,id) ? decor[id] : null;
  const prizes = () => [...Object.values(outfits),...Object.values(decor)].filter(item=>item.group);
  const stages = [
    {growth:0, names:{cat:'Kitten',dragon:'Egg',owl:'Egg'}},
    {growth:5, names:{cat:'Playful kitten',dragon:'Hatchling',owl:'Owlet'}},
    {growth:30, names:{cat:'Young cat',dragon:'Young dragon',owl:'Young owl'}},
    {growth:100, names:{cat:'Adult cat',dragon:'Adult dragon',owl:'Adult owl'}},
    {growth:240, names:{cat:'Star cat',dragon:'Star dragon',owl:'Star owl'}},
    {growth:500, names:{cat:'Legendary cat',dragon:'Legendary dragon',owl:'Legendary owl'}},
  ];
  const unlocks=['Your first portrait','A happy dance','Ball play','Sunset garden','Star magic','Aurora & trophy'];
  const maxGrowth = stages[stages.length - 1].growth;
  let api, current = null, snapshot = null, problem = '', notice = '', active = false, tapped = false;

  let tab = 'home', snack = '', celebrating = false;
  const tabs = {home:'Home', food:'Food', shop:'Shop', inventory:'Inventory'};

  function valid(record) {
    if (!record || typeof record !== 'object' || Array.isArray(record) || ![1,2].includes(record.version) ||
        typeof record.species !== 'string' || !Object.hasOwn(species, record.species) || typeof record.name !== 'string' ||
        !record.name.trim() || record.name !== record.name.trim() || record.name.length > 20 ||
        !Number.isSafeInteger(record.spent) || record.spent < 0 ||
        !Number.isSafeInteger(record.growth) || record.growth < 0 || record.growth > (record.version===1?60:maxGrowth) ||
        !record.inventory || !record.equipped) return false;
    if(record.keepsake!==undefined && (!Number.isInteger(record.keepsake)||record.keepsake<0||record.keepsake>6)) return false;
    const hearts = record.hearts === undefined ? 0 : record.hearts;
    if (!Number.isSafeInteger(hearts) || hearts < 0 || (hearts && record.growth !== (record.version===1?60:maxGrowth) && record.growth<240) ||
        hearts > Math.floor(record.spent / 5)) return false;
    let cost = hearts * 5;
    for (const [group, catalog, slot] of [['outfits', outfits, 'outfit'], ['decor', decor, 'decor']]) {
      const owned = record.inventory[group], selected = record.equipped[slot];
      if (!Array.isArray(owned) || new Set(owned).size !== owned.length ||
          owned.some(id => typeof id !== 'string' || !Object.hasOwn(catalog, id)) ||
          (selected !== null && !owned.includes(selected))) return false;
      cost += owned.reduce((sum, id) => sum + catalog[id].price, 0);
    }
    // Each growth point cost 2 stars originally and costs 5 now.
    // Every point bought at the new price adds 3 to the old total.
    const offset = AppStore.sandbox && Number.isSafeInteger(record.testOffset) ? record.testOffset : 0;
    const credit=record.version===2 ? record.credit ?? 0 : 0;
    if(!Number.isSafeInteger(credit) || credit<0 || credit>180 || credit>record.growth) return false;
    const paid=record.growth-credit;
    const extra = record.spent + offset - cost - 2 * paid;
    return extra >= 0 && extra <= 3 * paid && extra % 3 === 0;
  }
  function read() {
    try {
      const raw = AppStore.getItem(KEY);
      if (raw === null) return {raw, value:null};
      const value = JSON.parse(raw);
      if (!valid(value)) return {raw, error:'Pet data is invalid. No changes were made; restore the saved data to continue.'};
      // Map legacy progress within each stage, preserving actual spending.
      // Store the upgraded record only on the next successful pet write.
      if(value.version===1) {
        const old=[0,2,8,24,60], g=value.growth;
        const i=old.findLastIndex(n=>g>=n);
        value.growth=stages[i].growth+(i===4?0:Math.floor((g-old[i])*
          (stages[i+1].growth-stages[i].growth)/(old[i+1]-old[i])));
        value.credit=value.growth-g;
        value.version=2;
      }
      return {raw, value};
    } catch (error) {
      if (error instanceof SyntaxError) return {error:'Pet data is invalid. No changes were made; restore the saved data to continue.'};
      api.storageFailure();
      return {error:'Pet storage is unavailable. Changes cannot be saved on this device.'};
    }
  }
  function refresh() {
    const result = read();
    problem = result.error || '';
    if (!problem) { snapshot = result.raw; current = result.value; }
    else { snapshot = null; current = null; }
  }
  function earnings() {
    try {
      const value = api.getEarnings();
      return Number.isSafeInteger(value) && value >= 0 ? value : null;
    } catch { return null; }
  }
  function balance() {
    if (problem) return null;
    const earned = earnings();
    return earned === null || (current && earned < current.spent) ? null : earned - (current ? current.spent : 0);
  }
  function stageIndex(growth) {
    return stages.reduce((current,stage,index) => growth >= stage.growth ? index : current,0);
  }
  function sound(name) {
    if (api.SND && typeof api.SND[name] === 'function') api.SND[name]();
  }
  async function change(mutator, success, focusId, spending = false, food = null, purchase = null) {
    if (problem) return;
    if (typeof navigator === 'undefined' || !navigator.locks || typeof navigator.locks.request !== 'function') {
      notice = 'Safe saving is unavailable in this browser. Pet changes are disabled to protect your stars.';
      render(); return;
    }
    const expected = snapshot;
    try {
      await navigator.locks.request(LOCK, () => {
        const latest = read();
        if (latest.error) { problem = latest.error; current = null; return; }
        if (latest.raw !== expected) {
          snapshot = latest.raw; current = latest.value;
          notice = 'Your pet changed in another tab. The latest pet is shown; please try again.';
          return;
        }
        if (spending) Rewards.sync();
        const available = balance();
        if (spending && available === null) {
          notice = 'Star earnings are unavailable or lower than your saved spending. No changes were made.';
          return;
        }
        const next = current ? JSON.parse(JSON.stringify(current)) : null;
        const result = mutator(next, available);
        if (typeof result === 'string') { notice = result; return; }
        if (!valid(result)) { notice = 'This change could not be saved.'; return; }
        const raw = JSON.stringify(result);
        try {
          AppStore.setItem(KEY, raw);
          if (AppStore.getItem(KEY) !== raw) throw new Error('Save could not be verified');
        } catch {
          api.storageFailure();
          problem = 'Pet storage is unavailable. The change could not be confirmed; reload to check your pet.';
          current = null; snapshot = null; return;
        }
        snapshot = raw; current = result; notice = success;
        if (food) {
          snack = food.icon;
          celebrating = stageIndex(result.growth) !== stageIndex(latest.value.growth);
        }
        sound(food ? (celebrating ? 'grow' : 'feed') : spending ? 'buy' : latest.value ? 'equip' : result.species);
      });
    } catch {
      notice = 'Safe saving is unavailable. No pet change was confirmed.';
    }
    if (api.updateHeader) api.updateHeader(notice === success ? purchase : null);
    if (active) {
      render();
      if (spending) api.$(snack ? '.pet-room' : '#pet-status')?.scrollIntoView?.({block:'nearest'});
      const target = focusId && api.$('#' + focusId);
      if (target && typeof target.focus === 'function') target.focus({preventScroll:spending});
    }
    if(celebrating && typeof confetti==='function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) confetti();
    snack = ''; celebrating = false;
  }
  function button(label, action, id, disabled, accessibleLabel) {
    const props = {class:'btn pet-button', type:'button', onclick:action};
    if (id) props.id = id;
    if (accessibleLabel) props['aria-label'] = accessibleLabel;
    if (disabled) props.disabled = 'disabled';
    return api.el('button', props, label);
  }
  function art(id, className) {
    return api.el('img', {src:`assets/images/pets/pet-${id}.svg`, alt:'', class:className, width:'180', height:'180'});
  }
  function setup() {
    const e = api.el;
    const name = e('input', {id:'pet-name', maxlength:'20', required:'required', autocomplete:'off'});
    const choices = Object.entries(species).map(([id, label]) => {
      const input = e('input', {type:'radio', name:'pet-species', value:id, required:'required'});
      return {id, input, label:e('label', {class:'pet-species'}, input, art(id, 'pet-choice-art'), e('strong', {}, label))};
    });
    const confirm = e('input', {type:'checkbox', id:'pet-confirm'});
    const submit = e('form', {class:'pet-setup', onsubmit:event => {
      event.preventDefault();
      const cleanName = name.value.trim();
      const choice = choices.find(item => item.input.checked);
      if (!cleanName || cleanName.length > 20) { notice = 'Choose a name of up to 20 characters.'; api.$('#pet-status').textContent = notice; name.focus(); return; }
      if (!confirm.checked) { notice = 'Please confirm your species choice is permanent.'; api.$('#pet-status').textContent = notice; confirm.focus(); return; }
      if (!choice) { notice = 'Choose a pet species.'; api.$('#pet-status').textContent = notice; return; }
      return change((old) => old ? 'Your pet already has a species.' : {
        version:2, species:choice.id, name:cleanName, spent:0, growth:0,
        inventory:{outfits:[], decor:[]}, equipped:{outfit:null, decor:null},
      }, `Welcome home, ${cleanName}!`, 'pet-tap');
    }},
    e('fieldset', {class:'pet-choices'}, e('legend', {}, 'Choose your friend'), ...choices.map(item => item.label)),
    e('label', {for:'pet-name'}, 'Your pet’s name (up to 20 characters)'), name,
    e('label', {class:'pet-confirm'}, confirm, ' I understand this species choice is permanent for this profile.'),
    e('button', {class:'btn pet-button', type:'submit'}, 'Welcome your pet'));
    return e('section', {class:'pet-panel'}, e('h2', {}, 'Meet your companion'),
      e('p', {}, 'Choose carefully: your pet’s species cannot be changed later. Your friend will always be happy to see you.'), submit);
  }
  function shopGroup(title, catalog, kind, available, prizesOnly = false) {
    const e = api.el;
    return e('section', {class:'pet-panel'}, e('h2', {}, title),
      e('div', {class:'pet-shop-grid'}, ...Object.entries(catalog).filter(([,item])=>Boolean(item.group) === prizesOnly).map(([id, item]) => {
        const group = prizesOnly ? (Object.hasOwn(outfits,id) ? 'outfits' : 'decor') : kind;
        const owned = kind !== 'food' && current.inventory[group].includes(id);
        const growth = kind === 'food' ? Math.min(item.growth, maxGrowth - current.growth) : 0;
        const hearts = kind === 'food' ? item.growth - growth : 0;
        const benefit = [growth && '+' + growth + ' growth', hearts && '+' + hearts + ' ♥'].filter(Boolean).join(' · ');
        const newStage = stageIndex(current.growth + growth);
        const locked = item.group && (typeof Rewards === 'undefined' || !Rewards.unlocked(item.group));
        const unavailable = locked || available === null || available < item.price || owned;
        const why = owned ? 'Already owned' : locked ? 'Earn an advanced ' + item.subject + ' badge' : available === null ? 'Balance unavailable' :
          available < item.price ? 'Earn ' + (item.price - available) + ' more ⭐' : '';
        const action = () => change((next, stars) => {
          if (!next) return 'Choose a pet first.';
          if (item.group && !Rewards.unlocked(item.group)) return 'Earn a badge to unlock this reward.';
          if (stars < item.price) return 'Not enough stars.';
          if (kind === 'food') {
            next.growth += growth;
            next.hearts = (next.hearts || 0) + hearts;
          } else {
            if (next.inventory[group].includes(id)) return 'Already owned.';
            next.inventory[group].push(id);
          }
          next.spent += item.price;
          return next;
        }, kind === 'food' ? `${current.name} enjoyed the ${item.label}! ${benefit} · −${item.price} ⭐` +
          (newStage !== stageIndex(current.growth) ? ` 🎉 ${stages[newStage].names[current.species]}! Unlocked: ${unlocks[newStage]}` : '') :
          `${item.label} is yours! Open Inventory to equip it.`, `pet-buy-${id}`, true, kind === 'food' ? item : null, item.label);
        return e('article', {class:'pet-item'}, e('div', {class:'pet-item-icon', 'aria-hidden':'true'}, item.icon),
          e('h3', {}, item.label), benefit ? e('p', {}, benefit) : null,
          button(owned ? 'Owned' : item.group ? (locked ? 'Locked' : 'Claim free') : `${kind === 'food' ? 'Feed' : 'Buy'} · ${item.price} ⭐`, action, `pet-buy-${id}`, unavailable,
            owned ? item.label + ' owned' : item.group ? (locked ? 'Locked ' : 'Claim free ') + item.label : `${kind === 'food' ? 'Feed' : 'Buy'} ${item.label} for ${item.price} stars`),
          why ? e('small', {}, why) : null,
          !owned && kind !== 'food' && !item.group && typeof Rewards !== 'undefined' ?
            e('button',{type:'button',class:'pet-wish',id:'pet-wish-'+id,'aria-pressed':String(Rewards.wished(id)),
              'aria-label':'Wish for '+item.label,onclick:event=>{
                Rewards.toggle(id);
                const added = Rewards.wished(id);
                event.currentTarget.setAttribute('aria-pressed',String(added));
                event.currentTarget.textContent = added ? '♥ Saved' : '♡ Wish';
                api.$('#pet-status').textContent = Rewards.issue || item.label + (added ? ' added to your wish list!' : ' removed from your wish list.');
              }},Rewards.wished(id) ? '♥ Saved' : '♡ Wish') : null);
      })));
  }
  function inventoryGroup(title, group, slot, catalog) {
    const e = api.el;
    const owned = current.inventory[group], selected = current.equipped[slot];
    return e('section', {class:'pet-inventory-group'}, e('h3', {}, title),
      !owned.length ? e('p', {}, 'Nothing here yet.') : e('div', {class:'pet-inventory-buttons'},
        ...owned.map(id => button(`${catalog[id].icon} ${catalog[id].label}${selected === id ? ' (equipped)' : ''}`,
          () => change(next => { if (!next || !next.inventory[group].includes(id)) return 'This item is not owned.'; next.equipped[slot] = id; return next; },
            `${catalog[id].label} equipped!`, `pet-equip-${id}`), `pet-equip-${id}`, selected === id)),
        selected ? button(`Remove ${catalog[selected].label}`, () => change(next => {
          if (!next) return 'Choose a pet first.'; next.equipped[slot] = null; return next;
        }, 'Item removed. It stays in your inventory.', `pet-equip-${selected}`), `pet-remove-${slot}`) : null));
  }
  function portraitId(index) {
    if(!index) return current.species==='cat'?'kitten':'egg-'+current.species;
    return current.species+(index===3?'':'-'+(index+1));
  }
  function cheer(message) {
    if (!current || problem) return null;
    const e = api.el;
    return e('div', {class:'pet-cheer', role:'status'}, art(portraitId(stageIndex(current.growth)), 'pet-cheer-art'),
      e('p', {class:'pet-cheer-bubble'}, `${current.name}: ${message}`));
  }
  function home() {
    const e = api.el, available = balance(), index = stageIndex(current.growth), next = stages[index + 1];
    const image = portraitId(index);
    const outfit = current.equipped.outfit && outfits[current.equipped.outfit];
    const decoration = current.equipped.decor && decor[current.equipped.decor];
    function select(id) {
      tab = id; notice = ''; render(); api.$('#pet-tab-' + id)?.focus?.({preventScroll:true});
    }
    const quest=Rewards.adventure;
    const personality={cat:'What’s hiding in the garden?',dragon:'Let’s fly on a treasure hunt!',owl:'Every try teaches us something.'}[current.species];
    const season=['❄️','🌸','☀️','🍁'][Math.floor(((new Date().getMonth()+1)%12)/3)];
    const treasure=['🐚','🪁','🧸','🎨','🪐','💎','🦋'];
    const content = {
      home: () => e('section', {class:'pet-panel'}, e('h2', {}, 'Growth journey'),
        e('ol',{class:'pet-album'},...stages.map((stage,i)=>
          e('li',i===index?{'aria-current':'step'}:{},
            art(portraitId(i),i>index?'locked':''),
            e('strong',{},(i>index?'🔒 ':'')+stage.names[current.species]),
            e('small',{},stage.growth*5+' ⭐ · '+unlocks[i])))),
        e('p',{},'Each 5 stars of food adds 1 growth point. After Legendary, earn a heart instead. Your memories and hearts stay forever.'),
        button('Feed ' + current.name, () => select('food'), 'pet-feed'),
        e('h2',{},'🗺️ Today’s treasure hunt'),
        e('p',{},current.name+': '+personality),
        e('p',{},quest.won?'Treasure found! +5 ⭐ and a keepsake.':'Earn '+quest.goal+' practice stars in each of any two subjects for 5 bonus stars and a keepsake.'),
        e('ul',{class:'pet-stages'},...quest.steps.map(step=>e('li',{},(step.count>=quest.goal?'✓ ':'')+step.label+' '+Math.min(step.count,quest.goal)+'/'+quest.goal))),
        index===5?e('p',{class:'aurora-quest'},quest.legendaryWon?
          '🏆 Aurora quest complete! +5 ⭐ · '+quest.trophies.length+' trophies':
          '🌌 Aurora quest · Finish all three trails for a trophy and 5 extra stars.'):null,
        button('Explore subjects',()=>api.navigate('subjects')),
        e('h3',{},'Memory album · '+quest.badges.length+' treasures'),
        index===5?e('p',{},'🏆 Legendary companion · '+current.name+' · '+season+' Seasonal garden'):null,
        quest.badges.length?e('p',{},'Choose a keepsake to display beside your pet.'):null,
        e('div',{class:'treasures'},...treasure.slice(0,quest.badges.length).map((icon,i)=>
          button(icon+(current.keepsake===i?' · Remove':''),()=>change(record=>{
            if(record.keepsake===i) delete record.keepsake;
            else record.keepsake=i;
            return record;
          },current.keepsake===i?'Keepsake put away.':'Keepsake on display!','treasure-'+i),'treasure-'+i,false,'Toggle keepsake '+icon))),
        quest.badges.length?e('details',{},e('summary',{},'Adventure dates'),
          e('div',{class:'treasures'},...quest.badges.slice().reverse().map((id,i)=>e('span',{},
            treasure[(quest.badges.length-i-1)%treasure.length]+' '+id.slice(6))))):null),
      food: () => shopGroup('Choose a snack', foods, 'food', available),
      shop: () => e('div', {}, shopGroup('Outfits', outfits, 'outfits', available), shopGroup('Room decorations', decor, 'decor', available),
        shopGroup('Badge rewards', {...outfits,...decor}, 'prizes', available, true)),
      inventory: () => e('section', {class:'pet-panel'}, e('h2', {}, 'Your inventory'), e('p', {}, 'Wear one outfit and display one decoration at a time. Swapping is free.'),
        inventoryGroup('Outfits', 'outfits', 'outfit', outfits), inventoryGroup('Decorations', 'decor', 'decor', decor)),
    };
    return [
      e('section', {class:'pet-home-panel'},
        e('div', {class:'pet-room room-' + index + (snack ? ' pet-eating' : '') + (celebrating ? ' pet-level-up' : '')}, decoration ? e('span', {class:'pet-room-decor', role:'img', 'aria-label':decoration.label}, decoration.icon) : null,
          treasure[current.keepsake]?e('span',{class:'pet-keepsake'},treasure[current.keepsake]):null,
          e('button', {id:'pet-tap', class:`pet-tap pet-stage-${index + 1}${tapped ? ' pet-tapped' : ''}`, type:'button', 'aria-label':`Give ${current.name} a friendly tap`, onclick:() => {
            notice = `${current.name} is happy to see you!`; tapped = true; sound(current.species); render(); tapped = false; const tap = api.$('#pet-tap'); if (tap) tap.focus();
          }}, e('span', {class:'pet-portrait'},
            art(image, 'pet-home-art'),
            outfit ? e('span', {class:'pet-room-outfit wear-' + current.equipped.outfit, role:'img','aria-label':outfit.label}, outfit.icon) : null,
            snack ? e('span', {class:'pet-snack','aria-hidden':'true'}, snack) : null,
            snack ? e('span', {class:'pet-yum','aria-hidden':'true'}, celebrating ? '🎉' : '❤️') : null,
            index === 1 && current.species !== 'cat' ? e('span', {class:'pet-hatch-shell','aria-hidden':'true'}) : null,
            index === 2 ? e('span', {class:'pet-growth-accent','aria-hidden':'true'},'🌱') : null,
            index === 3 ? e('span', {class:'pet-growth-accent','aria-hidden':'true'},'⭐') : null,
            index === 4 ? e('span', {class:'pet-growth-accent','aria-hidden':'true'},'✨') : null),
            e('span', {class:'pet-pat'}, '♡ Tap to pet')),
          e('span', {class:'pet-scenery','aria-hidden':'true'}, ['🌱','🌼','🌳','🌻','🌠',season][index])),
        e('div', {class:'pet-home-copy'}, e('h2', {}, current.name), e('p', {}, `Stage ${index + 1} of 6 · ${stages[index].names[current.species]}`),
          e('p', {class:'pet-balance'}, available === null ? 'Star balance unavailable' : `${available} stars to spend`),
          e('p', {}, next ? `${current.growth} of ${next.growth} growth points · ${5*(next.growth-current.growth)} more food stars to ${next.names[current.species]}` : `Fully grown · ${current.hearts || 0} happiness hearts ♥`),
          next ? e('progress', {max:String(next.growth), value:String(current.growth), 'aria-label':'Growth toward next stage'}) :
            e('p', {}, 'Feed for happiness! Every 5 stars adds one heart.'),
          e('p', {id:'pet-status', class:'pet-status', role:'status','aria-live':'polite'}, notice || personality),
          index>=1?button(index===1?'Happy dance':index>=4?'Play star catch':'Play ball',()=>{
            const room=api.$('.pet-room');
            const toy=e('span',{class:'pet-toy','aria-hidden':'true'},index===1?'🎵':index>=4?'🌟':'⚽');
            room.querySelector('.pet-toy')?.remove();
            room.append(toy); sound(current.species);
            api.$('#pet-status').textContent=current.name+(index===1?' dances with you!':' caught it!');
            if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
              room.querySelector('.pet-home-art').animate([{rotate:'0deg'},{rotate:'-12deg',translate:'0 -12px'},{rotate:'12deg'},{rotate:'0deg'}],{duration:650});
            setTimeout(()=>toy.remove(),1300);
          }):null,
          button('Tell me a joke', api.tellJoke))),
      available === null ? e('p', {class:'pet-warning'}, 'Purchases paused. Check your saved stars and reload. Your items are safe.') : null,
      e('div', {class:'pet-tabs',role:'group','aria-label':'Pet sections'}, ...Object.entries(tabs).map(([id,label]) =>
        e('button', {type:'button',id:'pet-tab-' + id,'aria-pressed':String(tab === id),onclick:()=>select(id)},label))),
      content[tab](),
      tab === 'food' || tab === 'shop' ? button('Earn more stars →', () => api.navigate('subjects')) : null,
      typeof Rewards !== 'undefined' ? e('button',{type:'button',class:'pet-wish',onclick:Rewards.open},'⭐ My stars & wishes') : null,
      e('p', {class:'pet-intro'}, 'Spending stars here keeps your trophy totals intact.'),
    ];
  }
  function render() {
    const e = api.el, root = api.$('#pet');
    root.replaceChildren(e('div', {class:'pet-page'},
      e('div', {class:'pet-heading'}, button('← All subjects', () => api.navigate('subjects')), e('h1', {}, 'Pet home')),
      problem || !current ? e('p', {id:'pet-status', class:'pet-status', role:'status', 'aria-live':'polite'}, problem || notice) : null,
      problem ? e('p', {class:'pet-warning'}, 'Your saved pet has not been replaced. Try again when storage is available.') : current ? home() : setup()));
  }
  function init(helpers) {
    api = helpers; active = false; notice = ''; refresh();
    if (!AppStore.sandbox && typeof window !== 'undefined' && window.addEventListener) window.addEventListener('storage', event => {
      if (event.key !== KEY && event.key !== null) return;
      refresh(); notice = 'Pet data changed in another tab.';
      if (api.updateHeader) api.updateHeader();
      if (active) render();
    });
  }
  function handleRoute(path) {
    active = path === 'pet' || path === 'pet/shop';
    if (!active) return false;
    tab = path === 'pet/shop' ? 'shop' : 'home'; notice = ''; refresh(); if (api.updateHeader) api.updateHeader(); render(); api.show('pet'); api.focusHeading(); return true;
  }
  function portrait(className) {
    if (!current || problem) return null;
    return art(portraitId(stageIndex(current.growth)), className);
  }
  function homeSummary() {
    if (!current || problem) return '';
    const index = stageIndex(current.growth), next = stages[index+1];
    return stages[index].names[current.species] + ' · ' + (next
      ? (next.growth - current.growth) + ' growth to next stage'
      : (current.hearts || 0) + ' happiness hearts ♥');
  }
  function refreshWishes() {
    if (!active || tab !== 'shop') return;
    for (const id of Object.keys({...outfits,...decor})) {
      const wish = api.$('#pet-wish-' + id);
      if (wish) {
        wish.setAttribute('aria-pressed',String(Rewards.wished(id)));
        wish.textContent = Rewards.wished(id) ? '♥ Saved' : '♡ Wish';
      }
    }
  }
  function testPet(speciesId,index) {
    if (!AppStore.sandbox || !Object.hasOwn(species,speciesId) || !stages[index] || problem) throw Error('Pet unavailable.');
    const next=current ? JSON.parse(JSON.stringify(current)) : {
      version:1,name:'Scout',spent:0,inventory:{outfits:[],decor:[]},equipped:{outfit:null,decor:null}
    };
    next.version=2; next.credit=0; next.species=speciesId;
    next.growth=stages[index].growth;
    next.hearts=0;
    // Simulated growth must leave previously paid food and inventory intact.
    const items=[...next.inventory.outfits,...next.inventory.decor];
    next.testOffset=items.reduce((n,id)=>n+shopItem(id).price,0)+5*next.growth-next.spent;
    if (!valid(next)) throw Error('Could not create this pet.');
    AppStore.setItem(KEY,JSON.stringify(next));
    refresh();
  }
  return {catalog:()=>({outfits,decor}),testPet,init, refresh, handleRoute, cheer, portrait, get homeSummary(){return homeSummary();}, refreshWishes, shopItem, prizes, get readable(){return !problem;}, get availableStars() { return balance(); }, get state() { return current ? JSON.parse(JSON.stringify(current)) : null; }};
})();
