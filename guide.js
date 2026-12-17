'use strict';
const Guide=(()=>{
  const {btn,rows}=Activities;
  const topics={
    start:['🚀 Getting started','Pick Math or Computer Science. Continue opens your last activity. Choose All to see every activity, or tap a heart to add a favorite.','Tap an activity to choose a level. To leave a round briefly, use Home and resume it there before starting another activity.'],
    learn:['🦉 Learning Coach','Try Practice 5 for a short lesson. My plan suggests what to practice based on accuracy and mistakes. Review lets you work on missed questions.','Grades are approximate guides. Any level is open. A filled dot marks a mastered level. Solve independently on the first try for mastery. Earlier mastery stays earned.'],
    stars:['⭐ Stars & rewards','Tap your star balance to see rewards and spending. Stars can pay for pet care, items and arcade access. Gems have their own shop.','The star estimate depends on difficulty and previous mastery. Repeating easier mastered work gradually earns less. Partial credits carry over. Independent mastery and certain milestones earn one-time bonuses.'],
    pet:['🐾 Pet care','Adopt a friend, name it and choose a species. Visit your pet to feed it and watch it grow. Check star prices before buying.','Open the pet shop to unlock outfits and room decorations. Equip owned items to change the look.'],
    arcade:['🎮 Fun Arcade','Unlock each game once with stars. The games share a daily time allowance. Check the arcade for today’s remaining time and extension prices.','Open Help during play to pause. Dragon Dash waits for Resume. Pet Island continues when you close Help. Tutorials use no playtime.'],
    island:['🏝️ Pet Island','Build by choosing a material and tapping or dragging across squares. Tap a stack to add height. Move selects a stack then its new square. Undo and Redo reverse edits.','Pinch or use + and − to zoom. Pan moves your view. Try Top view, Rotate and Center. Plans shows a preview and a gold square to build next.','Explore moves your pet. Walk to new squares for treasures. Goals unlock materials. My islands keeps separate layouts and shares unlocks, gems and discoveries.'],
    dash:['🐉 Dragon Dash','Tap to jump over ground obstacles. Tap twice to double jump. Swipe down or press Slide under overhead hazards. Speed grows as you travel.','Collect gems in a row for combos. A bubble blocks one hit. Magnet draws gems closer, Turbo speeds you up and Flight carries you above obstacles. Press Pause for a break.'],
    shop:['💎 Gems & shop','Earn gems in Dragon Dash or by finishing island goals and finding treasures. Choose an item to preview it. The heart saves it to your wish list for free.','Buy a decoration once, then place it in Build. Equip owned effects for Dragon Dash. Check History to see gem changes.'],
    book:['🏆 Trophies & collections','Open Trophies to see achievements and progress. The arcade Collection book shows owned items, skies and hidden treasures.','A gray entry is still waiting to be found. Explore new squares to fill the treasure page. Identical positions count once across islands.'],
    money:['💰 Money journal','Record income and spending with a description and amount. Use a savings goal to track progress.','The journal tracks amounts you enter. Stars and gems are separate from this balance.'],
    settings:['⚙️ Settings & backups','Use Settings to manage your name, sound and backups. Export a backup before changing devices or clearing browser data.','Keep the file private. On the new device, open Settings and restore the saved file. Back up the current device first because restoration replaces local progress.'],
    faq:['💬 Common questions','Why did my suggestion change? Recent first tries help the Coach choose practice. You can always choose another level.','Where did my stars go? Tap the balance to see your history. For gems, check Gem Shop history.','Why is my game unavailable? Open the arcade to check unlocks and remaining shared time. Playtime resets at local midnight.'],
    adults:['🌱 Guide for grown-ups','The activities offer practice and enrichment for grades 3–5. Grade labels describe individual tasks and are estimates. They do not certify grade placement or full coverage of state standards.','The Coach looks at up to ten recent responses per skill and level. At least five attempts and 90% independent success demonstrate mastery. Encourage hints when needed and revisit the skill later.','Progress is stored in this browser on this device. Keep periodic backups. After a complete online load, try reopening offline before traveling. See Settings & backups for transfers.']
  };
  const demos={
    place:[
      ['3 4 8 2','What is the value of the 4?',['40','400'],1,'Four hundreds sit two places left of the ones.'],
      ['3,482','To round to hundreds, which digit do you check?',['8','2'],0,'Check the tens digit.'],
      ['3,482 ≈ ?','Eight tens is more than halfway. Round to the nearest hundred.',['3,400','3,500'],1,'Move up one hundred.']],
    numbers:[
      ['● ● ● ●\n● ● ● ●','Which pair makes eight?',['2 × 4','2 × 3'],0,'Count four dots in each row.'],
      ['1, 2, 4, 8','Eight has four factors. Is it prime?',['Yes','No'],1,'A prime has exactly two factors.'],
      ['8, 16, 24, ?','Find the next positive multiple of 8.',['28','32'],1,'Add 8 to 24.']],
    lab:[
      ['0 ├─┼─●─┼─┤ 1','How many equal jumps span this line?',['3','4'],1,'Count gaps, including the first and last.'],
      ['0 ├─┼─●─┼─┤ 1','Which fraction names the dot?',['2/4','3/4'],0,'Start at 0 and count two jumps.'],
      ['■■□□','Which fraction covers the same amount?',['1/4','1/2'],1,'Two out of four is half.']],
    decimal:[
      ['7/10','Which is seven tenths?',['0.07','0.7'],1,'Tenths are just to the right of the decimal point.'],
      ['0.7 = ?','Write the same amount in hundredths.',['0.70','0.07'],0,'Put the extra zero at the end.'],
      ['0.70 − 0.65','What is the difference?',['0.5','0.05'],1,'70 minus 65 is five hundredths.']],
    cash:[
      ['$2.45 × 2','Buy two notebooks. What do they cost together?',['$4.90','$4.45'],0,'Double the 45 cents as well.'],
      ['$5.00 − $4.90','How much change will you get?',['$1.00','$0.10'],1,'Count up from 490 cents to 500 cents.'],
      ['10¢','How do you enter that amount in dollars?',['0.10','10'],0,'A dime is one tenth of a dollar.']],
    story:[
      ['53 hikers · 8 seats','What operation tells you how many full vans you can fill?',['Add','Divide'],1,'Make equal groups of eight.'],
      ['6 × 8 = 48','How many hikers still need seats?',['5','6'],0,'Subtract 48 from 53.'],
      ['48 + 5 = 53','How many vans do you need in total?',['6','7'],1,'The five remaining hikers need another van.']],
    equation:[
      ['(? + 3) × 4 = 28','What should you undo first?',['Multiply by 4','Add 3'],0,'Undo the outer operation.'],
      ['? + 3 = 7','Find the missing number.',['10','4'],1,'Subtract 3 from both sides.'],
      ['(4 + 3) × 4','Check your solution. What is the result?',['28','16'],0,'Calculate inside the parentheses first.']],
    div:[
      ['157 ÷ 6','Six cannot fit into 1. Bring down 5. How many sixes fit in 15?',['2','3'],0,'Three sixes would be too large.'],
      ['15 − 12 = 3','Bring down 7 beside the remainder. What do you divide next?',['10','37'],1,'Write 7 to the right of 3.'],
      ['37 ÷ 6','Six sixes make 36. What is the complete answer to 157 ÷ 6?',['26 R 1','26 R 3'],0,'37 minus 36 leaves 1.']],
    frac:[
      ['1/2 + 1/4','Rename one half in fourths.',['1/4','2/4'],1,'Double the numerator and denominator.'],
      ['2/4 + 1/4 = ?/4','Which number goes above the bar?',['3','4'],0,'Keep the denominator and add 2 + 1.']],
    island:[
      ['🌱 🌱 🌱','Choose wood for your first block.',['Wood','Water'],0,'Wood makes a solid block.'],
      ['🌱 🌱 🌱','Build on the middle square.',['Left','Middle','Right'],1,'Choose the square between the two ends.'],
      ['🌱 🪵 🌱','Make the wooden stack taller.',['Tap wood','Erase'],0,'Tap the same block again.'],
      ['🌱 🪵² 🌱','Which tool lets you relocate the stack?',['Rotate','Move'],1,'Rotate changes your view.'],
      ['🌱 🪵² 🌱','The stack is selected. Move it one square right.',['Left','Right'],1,'Choose the empty square on the right.'],
      ['🌱 🌱 🪵²','Switch to walking with your pet.',['Build','Explore'],1,'Explore lets you walk.']],
    dash:[
      ['🐉  ·  🪨','A rock is on the ground. Clear it!',['Jump ↑','Slide ↓'],0,'Jump above ground obstacles.'],
      ['🐉  ·  🌉','There is room underneath a low bridge.',['Jump ↑','Slide ↓'],1,'Stay low to go underneath.'],
      ['🐉  ·  🪨🪨','You are already in the air. Jump higher.',['Slide ↓','Jump again'],1,'A second tap gives a double jump.'],
      ['🫧  ·  🪨','Your bubble just blocked a rock. What happens next?',['Bubble stays','Bubble pops'],1,'Each bubble blocks one hit.']],
    robot:[
      ['·   ·   ⭐\n🤖  ·   ·','Reach the star. First move right.',['North ↑','East →'],1,'East moves right.'],
      ['·   ·   ⭐\n·   🤖  ·','Line up underneath the star.',['East →','West ←'],0,'Move one more square right.'],
      ['·   ·   ⭐\n·   ·   🤖','Finish the route.',['South ↓','North ↑'],1,'Move up to the star.']],
    jig:[
      ['3  □\n□  2','Bank 37, 42, 34, 72. Which digit finishes the top row and starts the right column?',['4','7'],1,'The right column must end in 2. Try 72.'],
      ['3  7\n□  2','37 and 72 are used. Complete 34 down and 42 across.',['4','3'],0,'Both runs share a 4.']]
  };
  const stretch={
    place:['Estimate 1,451 + 2,451 by rounding each to hundreds.',['3,900','4,000'],1,'1,500 + 2,500 makes 4,000.'],
    numbers:['Which number is both a multiple of 6 and a factor of 48?',['12','18'],0,'12 = 6 × 2 and 48 = 12 × 4.'],
    lab:['How many sixths fit into 3 wholes?',['9','18'],1,'Each whole contains six sixths.'],
    decimal:['Which number times 4 equals 1.20?',['0.30','0.03'],0,'120 hundredths divided by 4 gives 30 hundredths.'],
    cash:['Three tickets cost $2.75 each. What change do you get from $10?',['$2.25','$1.75'],1,'The total is $8.25.'],
    story:['You need 39 muffins. Packs hold 6 and cost $4. How much do you spend?',['$28','$24'],0,'Buy seven packs because six hold only 36.'],
    equation:['Which value makes (18 − ?) × 3 = 21?',['7','11'],1,'18 minus 11 equals 7. Then multiply by 3.'],
    add:['Find the missing digit in 4□8 + 275 = 733.',['4','5','6'],1,'733 − 275 = 458.'],
    sub:['Which number minus 298 gives 407?',['705','695','709'],0,'Add 298 back to 407.'],
    mul:['Which has the same product as 24 × 16?',['12 × 8','48 × 8'],1,'Double one factor and halve the other.'],
    div:['Which gives the same quotient as 936 ÷ 24?',['468 ÷ 12','468 ÷ 24'],0,'Halve both numbers.'],
    frac:['Which sum makes exactly one whole?',['1/2 + 1/3','3/8 + 5/8'],1,'Eight eighths make one whole.'],
    mix:['You pack 6 boxes of 12 and give away 15. How many remain?',['57','63'],0,'Multiply before subtracting.'],
    robot:['Which program uses fewer blocks to move east four spaces?',['East × 4','East × 2 twice'],0,'One block with a repeat count does the job.'],
    patterns:['A pattern repeats red, blue, green. What is tile 14?',['Red','Blue','Green'],1,'Four groups take 12 tiles. Count two more.'],
    digital:['Two articles disagree. What helps you check the facts?',['Likes','Original evidence'],1,'Trace each claim back to its source.'],
    bits:['Which light must turn off to change 15 to 11?',['4','2'],0,'15 − 11 = 4.'],
    sorting:['Who improved more? A goes from 3 to 11. B goes from 8 to 14.',['A','B'],0,'Compare increases of 8 and 6.'],
    cipher:['A forward shift of two produced B. What was the original letter?',['D','Z'],1,'Count back two letters, wrapping around A.'],
    algorithms:['The rule is score ≥ 8. Which pair best checks the boundary?',['7 and 8','9 and 12'],0,'Test just below and exactly at the cutoff.']
  };
  let active=null;
  function context(){
    const [part,id,skill]=location.hash.slice(1).split('/');
    if(part==='learn')return Object.hasOwn(rows,skill)?skill:'learn';
    if(part==='pet')return 'pet';
    if(part==='coding'&&id==='mission')return 'robot';
    if(id==='trophies')return 'book';
    if(part==='arcade'&&id==='islands')return 'island';
    if(Object.hasOwn(rows,id)||Object.hasOwn(topics,id))return id;
    return Object.hasOwn(topics,part)?part:null;
  }
  function dismiss(){
    if(!active)return;
    const {d,resume}=active;active=null;
    d.close();resume();
  }
  function open(id=context(),challenge=false,tour=false){
    if(active)return;
    const d=Activities.dialog('Help Center'),game=!paused&&G?.started&&!G.over?G:null;
    const start=Date.now(),resumeArcade=Arcade.helpPause();
    if(game)stopTimer();
    active={d,resume(){
      resumeArcade?.();
      if(game&&game===G&&!game.over){
        game.start+=Date.now()-start;
        if(game.mode!=='off')game.tid=setInterval(tick,200);
      }
    }};
    d.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
    function header(label,back){
      const h=el('h2',{tabindex:-1},label);
      d.replaceChildren(el('div',{class:'head51'},back?btn('← Back',back):null,btn('Close',dismiss)),h);
      d.scrollTop=0;h.focus();
    }
    function menu(){
      header('🦉 Help Center');
      for(const [name,keys] of [['Getting around',Object.keys(topics)],['Math','math'],['Computer Science','coding']]){
        d.append(el('h3',{},name),el('div',{class:'links51'},...(Array.isArray(keys)?keys:Object.keys(rows).filter(k=>Activities.group(k)===keys))
          .map(k=>btn(topics[k]?.[0]||rows[k][0]+' '+Activities.title(k),()=>article(k)))));
      }
    }
    function article(k){
      const [label,...notes]=topics[k]||[rows[k][0]+' '+Activities.title(k),...rows[k].slice(3)];
      header(label,menu);
      if(demos[k])d.append(btn(Activities.read()['demo-'+k]?'✓ Replay tutorial':'Show me how',()=>demo(k),'go51'));
      notes.forEach((t,i)=>d.append(el('p',{},rows[k]&&i===1?el('strong',{},'Example · '):null,t)));
      if(rows[k]){
        d.append(el('p',{},k==='jig'?'Solve without revealing to earn up to '+PuzzleJig.DAILY_STAR_CAP+' stars a day.':k==='tables'?'Free exploration. Try finding pairs that give the same answer.':'Try independently for mastery credit. Use hints when you need them. See the level picker for estimated stars.'));
        if(stretch[k])d.append(btn('Try a stretch question',()=>demo(k,true)));
      }
      d.append(btn('Browse Help Center',menu));
    }
    function demo(k,enrich=false){
      const steps=enrich?[['🌟',...stretch[k]]]:demos[k];
      let index=0;
      function draw(){
        header(enrich?'Stretch question':'Try it here',()=>article(k));
        d.append(el('small',{},'Practice only · No stars, gems or playtime used'));
        if(index===steps.length){
          if(!enrich){
            Activities.put('demo-'+k,true);
            document.querySelectorAll('[data-tutorial="'+k+'"]').forEach(control=>control.textContent='Replay tutorial');
          }
          d.append(el('h3',{},'✓ Well done!'),el('p',{},enrich?stretch[k][3]:({robot:'East, East, North. Your robot reached the star!',jig:'37 and 42 across. 34 and 72 down. Every number fits!',dash:'Jump over low hazards and slide under high ones.',island:'Your stack moved. Now your pet can explore.'})[k]||'Try a question on your own. Use Hint for a clue, then ask for the next step if needed.'),btn('Done',dismiss,'go51'),btn('Replay',()=>{index=0;draw();}));return;
        }
        const [scene,q,choices,answer,hint]=steps[index],status=el('p',{role:'status'});
        d.append(el('div',{class:'scene51'},scene),el('strong',{},(index+1)+' / '+steps.length+' · '+q),
          el('div',{class:'links51'},...choices.map((choice,i)=>btn(choice,()=>{
            if(i!==answer){status.textContent=hint;return;}
            index++;draw();
          }))),status,btn('Skip',dismiss));
      }
      draw();
    }
    if(tour)demo(id);else if(challenge)demo(id,true);else if(id)article(id);else menu();
    d.showModal();
  }
  function tutorial(id){
    const done=Activities.read()['demo-'+id];
    const control=btn(done?'Replay tutorial':'Show me how',()=>open(id,false,true),'tutorial51');
    control.dataset.tutorial=id;
    return control;
  }
  return {open,dismiss,tutorial,hasTutorial:id=>Object.hasOwn(demos,id)};
})();
