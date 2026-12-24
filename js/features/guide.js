'use strict';
const Guide=(()=>{
  const {btn,rows}=Activities;
  const topics={
    pixel:['🎨 Pixel Studio','Open Computer Science and choose Pixel Studio. Select a color, then tap squares. Eraser turns a square white. The binary row shows 1 for painted and 0 for blank, regardless of color.','Try a checkerboard. Alternate 1 and 0 across a row, then reverse the pattern below it. Name your picture and tap Save.'],
    code:['🧱 Code Playground','Tap blocks to add them in order. The cursor begins at the top left. Paint fills the current square. Moving does not paint. Next color cycles through six inks.','Choose a count, tap Repeat, add blocks, then End repeat. Use one loop at a time. Step follows one instruction. Run shows the whole result. Tap a numbered block to remove it. Save keeps the program.'],
    projects:['📁 My Projects','Open Computer Science → My Projects. Tap a name to reopen it. Save updates the open project. Save a copy makes a new version and keeps your original.','Projects use this browser’s storage. Save a progress file in Settings before switching devices. Restoring replaces local progress, including projects. Creative play uses no stars or gems.'],
    start:['🚀 Getting started','Pick Math or Computer Science. Continue opens your last activity. Choose All to see every activity. Open one and tap ♡ Favorite beside its name. For Number Jig and Times Table Explorer, use the heart inside the activity.','To remove several, open Favorites → Edit Favorites. Select activities, then tap Done. Cancel keeps your list unchanged.','Tap an activity to choose a level. To leave a round briefly, use Home and resume it there before starting another activity.'],
    learn:['🦉 Learning Coach','Open My plan and tap Let’s practice for five questions. Choose another takes you to My skills. Pick Math or Computer Science, open a group and tap a skill to choose a level or see your progress.','Review lets you retry saved questions. Mixed challenge gives you three Math and three Computer Science questions. A filled dot marks a mastered level. Solve independently on the first try for mastery. Earlier mastery stays earned.'],
    stars:['⭐ Stars & rewards','Tap your star balance to see rewards and spending. Stars can pay for pet care, items and arcade access. Gems have their own shop.','The star estimate depends on difficulty and previous mastery. Repeating easier mastered work gradually earns less. Partial credits carry over. For ten correct answers, earn 10 stars at your star level, up to 15 above it, 5 one level below or 2 further down. Repeated mastered warm-ups earn 100%, 75%, 50%, 25%, then 10%.','Earn 15 for mastering a new level and 30 for all four. One-time round bonuses include 3 for 90% independent at the recommended star level and 5 for 80% independent on a harder level. Earn 5 for solving five different review questions independently and 5 for five independent answers in a six-question mixed challenge. Each bonus is awarded once per qualifying milestone.'],
    pet:['🐾 Pet care','Adopt a friend, name it and choose a species. Feed your pet through six stages. Visit Pet Home for today’s treasure hunt and memory album. Check star prices before buying.','Open the pet shop to unlock outfits and room decorations. Equip owned items to change the look.'],
    arcade:['🎮 Fun Arcade','Unlock each game once with stars. The games share a daily time allowance. Check the arcade for today’s remaining time and extension prices.','Open Help during play to pause. Dragon Dash waits for Resume. Pet Island continues when you close Help. Tutorials use no playtime.'],
    island:['🏝️ Pet Island','Build by choosing a material and tapping or dragging across squares. Tap a stack to add height. Move selects a stack then its new square. Undo and Redo reverse edits.','Pinch or use + and − to zoom. Pan moves your view. Try Top view, Rotate and Center. Plans shows a preview and a gold square to build next.','Explore moves your pet. Walk to new squares for treasures. Goals unlock materials. My islands keeps separate layouts and shares unlocks, gems and discoveries.'],
    dash:['🐉 Dragon Dash','Tap to jump over ground obstacles. Tap twice to double jump. Swipe down or press Slide under overhead hazards. Speed grows as you travel.','Collect gems in a row for combos. A bubble blocks one hit. Magnet draws gems closer, Turbo speeds you up and Flight carries you above obstacles. Press Pause for a break.'],
    shop:['💎 Gems & shop','Earn gems in Dragon Dash or by finishing island goals and finding treasures. Choose an item to preview it. The heart saves it to your wish list for free.','Buy a decoration once, then place it in Build. Equip owned effects for Dragon Dash. Check History to see gem changes.'],
    book:['🏆 Trophies & collections','Open Trophies to see achievements and progress. The arcade Collection book shows owned items, skies and hidden treasures.','A gray entry is still waiting to be found. Explore new squares to fill the treasure page. Identical positions count once across islands.'],
    money:['💰 Money journal','Record income and spending with a description and amount. Use a savings goal to track progress.','The journal tracks amounts you enter. Stars and gems are separate from this balance.'],
    settings:['⚙️ Settings & backups','In Settings → Learning preferences, turn grade guidance on or off. It changes labels and filters only. Your levels and progress stay the same.','Use Settings to manage your name, sound and voice previews. Cloud Sync lets a parent connect devices. Sign in on the main device first. Progress syncs automatically. On new devices, sign in with the same account and return home. Export a backup before changing devices or clearing browser data.','Keep the file private. On the new device, open Settings and restore the saved file. Back up the current device first because restoration replaces local progress.'],
    faq:['💬 Common questions','Why did my suggestion change? Recent first tries help the Coach choose practice. You can always choose another level.','Where did my stars go? Tap the balance to see your history. For gems, check Gem Shop history.','Why is my game unavailable? Open the arcade to check unlocks and remaining shared time. Playtime resets at local midnight.'],
    adults:['🌱 Guide for grown-ups','The activities offer practice and enrichment for grades 3–5. Grade labels describe individual tasks and are estimates. They do not certify grade placement or full coverage of state standards.','The Coach looks at up to ten recent responses per skill and level. With at least five attempts, 90% independent success demonstrates mastery. Below 60% the Coach suggests an easier level when available. Encourage hints when needed and revisit the skill later.','Progress saves locally and can sync with a connected parent account. Keep periodic backups. After a complete online load, try reopening offline before traveling. See Settings & backups for transfers.']
  };
  const demos={
    geometry:[['◻','How many equal sides are on a square?',['3','4'],1,'Trace all the way around.'],['◻','Which fold also makes the halves match?',['Corner to opposite corner','Cut off one small corner'],0,'The two triangles should match exactly.']],
    measure:[['2 cm ━━━ 7 cm','How long is the strip?',['5 cm','7 cm'],0,'Subtract the starting mark.'],['1 m = 100 cm','Add one meter to that strip.',['15 cm','105 cm'],1,'Combine the centimeters.']],
    clock:[['🕤','The long hand points at 6. How many minutes past?',['6','30'],1,'Each number counts five minutes.'],['9:30 → 10:10','How many minutes pass?',['40','80'],0,'Thirty until ten, then ten more.']],
    coords:[['(0, 0) → (3, 2)','Move along x first. Which direction?',['Right 3','Up 3'],0,'The first number measures steps right.'],['(3, 0)','Finish the trip to (3, 2).',['Right 2','Up 2'],1,'The second number measures steps up.']],
    build:[['□□□\n□□□','How many unit squares cover the base?',['5','6'],1,'Each row has three.'],['6 cubes per layer','Stack three layers. How many cubes?',['18','9'],0,'Use three equal groups of six.']],
    graphs:[['Fox ●●●   Owl ●●','Each dot is 2 votes. How many votes for Fox?',['6','3'],0,'Multiply three dots by two.'],['Fox 6   Owl 4','How many votes altogether?',['2','10'],1,'Combine the two counts.']],
    pixel:[['□ □ □ □','Paint the second square. Which row matches?',['0 1 0 0','1 0 0 0'],0,'Only the second bit is on.'],['□ ■ □ □','Paint the last square too.',['0 0 0 1','0 1 0 1'],1,'Keep the second square painted.']],
    code:[['▣ □ □ □','Which block colors the current square?',['Right','Paint'],1,'Moving leaves no ink.'],['Repeat × 3 · Paint · Right · End repeat','How many squares will be painted?',['3','4'],0,'Paint runs once per pass.'],['■ ■ ■ □','What shows one instruction at a time?',['Run','Step'],1,'Step lets you inspect each move.']],
    projects:[['A new drawing','Keep it for later.',['Name it and Save','Close without saving'],0,'Give it a name you will remember.'],['My Projects → Open drawing','Keep both the original and a new design.',['Save','Save a copy'],1,'Make a separate version.']],
    bugs:[
      ['Points = 2','The goal is 7. The code adds 3 and then 1. What does it produce?',['6','7'],0,'Start with 2, add 3 and then add 1.'],
      ['2 → 5 → 6','Tap the last instruction to fix it. What should replace Add 1?',['Add 3','Add 2'],1,'From 5 you need two more.'],
      ['2 → 5 → 7','How do you check your repair?',['Run test','Undo'],0,'Run the program again and check its final value.']],
    variables:[
      ['points = 4','The variable is a box named points. What is inside?',['0','4'],1,'Read the starting value.'],
      ['Add 3 twice','What will two steps add in total?',['6','3'],0,'3 + 3 = 6.'],
      ['4 + 6','Enter the final value in Your number.',['6','10'],1,'Include the starting value.']],
    computer:[
      ['🎙️ → 💻 → 🔊','You want to record a song. Pick an input.',['Microphone','Speaker'],0,'Choose the device that hears you.'],
      ['🎙️ → 💾','Keep the song after shutdown.',['RAM','Storage drive'],1,'RAM loses its contents when power is off.'],
      ['💾 → 🎵','Which part plays the song aloud?',['Speakers','Camera'],0,'Speakers send sound out.']],
    internet:[
      ['📱 → ? → 🖥️','Which device forwards a request between networks?',['Keyboard','Router'],1,'A router forwards messages.'],
      ['3 T · 1 C · 2 A','Packets arrived out of order. Tap the first piece.',['1 C','3 T'],0,'Start at sequence number 1.'],
      ['1 C → 2 A → 3 T','Which word arrives when you put them in order?',['CAT','TCA'],0,'Read in sequence order.']],
    ai:[
      ['Small < 10 g','An example weighs 7 g. Which label should you choose?',['Small','Large'],0,'Seven is below ten.'],
      ['7 g · 12 g','You trained with 7 g Small and 12 g Large. Which example is closest to 11 g?',['7 g','12 g'],1,'11 is just one gram away from 12.'],
      ['Train → Test → Improve','Your model gets every Small fruit right but misses Large fruit. What could help?',['Remove all Large fruit','Add correct Large examples'],1,'Include both groups and check labels.']],
    data:[
      ['🍎 🍐 🍎 🍊','How many times should you tap + for apples?',['2','3'],0,'Count just the red apples.'],
      ['🍎 2 · 🍐 1 · 🍊 1','If you tap + twice for one pear, how do you correct its bar?',['Tap +','Tap −'],1,'Subtract the extra mark.'],
      ['🍎 2 · 🍐 1 · 🍊 1','With the original four pictures charted, how many apples and oranges are there?',['3','4'],0,'Leave out the pear.']],
    search:[
      ['2 · 4 · 6 · 8 · 10','Find 8 by middle search. Where do you start?',['6','2'],0,'Start in the middle of the sorted list.'],
      ['8 is bigger than 6','Which side could still contain 8?',['Left','Right'],1,'The values increase to the right.'],
      ['8 · 10','Take the left middle of two. What did you find?',['10','8'],1,'Tap the left card.']],
    bits:[
      ['8 · 4 · 2 · 1','Build 10. Which is the largest value that fits?',['8','4'],0,'Start with 8.'],
      ['10 − 8','What else should light up?',['1','2'],1,'Add two more to reach ten.']],
    sorting:[
      ['A 3 → 8   B 4 → 7','How much did A improve?',['5','8'],0,'Subtract the starting score.'],
      ['A +5   B +3','Who goes first for smallest increase?',['A','B'],1,'Compare the increases.']],
    patterns:[
      ['🟡 🟢 🟡 🟢','Which color comes next?',['🟢','🟡'],1,'The group begins again.'],
      ['🟡 🟢 🟡 🟢 🟡','What follows the new yellow circle?',['🟢','🟡'],0,'Repeat yellow then green.']],
    algorithms:[
      ['Ask → ? → Check','Which step comes before checking an answer?',['Read the answer','Show a score'],0,'The program needs input first.'],
      ['Ask → Read → Check','What should the program do next?',['Erase the question','Show feedback'],1,'Tell the learner how it went.']],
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
    geometry:['Two angles make 180°. One is 65°. Find the other.',['115°','125°'],0,'Subtract 65 from 180.'],
    measure:['Pour 650 mL from 2 L. What remains?',['1,350 mL','350 mL'],0,'Start with 2,000 mL.'],
    clock:['Arrive at 11:10 after 45 minutes. When did you leave?',['10:35','10:25'],1,'Move back 10 minutes, then 35 more.'],
    coords:['Walk from (2, 5) to (5, 1) along grid lines. Shortest distance?',['7','4'],0,'Move 3 right and 4 down.'],
    build:['A 4 × 3 × 2 box loses 3 cubes. How many remain?',['24','21'],1,'Multiply the dimensions, then subtract three.'],
    graphs:['Each × is a ribbon. Three at ½ inch and two at ¼ inch. Total length?',['2 inches','5 inches'],0,'Three halves and two quarters make two wholes.'],
    bugs:['Score must double from 5. Then subtract 3. Which instruction must change to reach 8?',['Subtract 3','Double'],0,'Keep the doubling step and subtract 2 to reach 8.'],
    variables:['Start at 3. Add 2 three times. If the result is odd, add 1. What is stored?',['9','10'],1,'3 + 6 = 9, which is odd, so add 1.'],
    computer:['Which holds the working copy of a file while you edit it?',['RAM','Printer'],0,'RAM holds active data temporarily.'],
    internet:['Packets 3, 1 and 4 arrive. Which packet is missing from a set of four?',['2','5'],0,'Sequence numbers show the gap.'],
    ai:['A model is tested only on examples used to train it. What would make the test stronger?',['Repeat the same test','Try new labeled examples'],1,'A separate test shows how well the model handles new cases.'],
    data:['Two groups have 8 and 12 votes. Two votes move from the larger to the smaller. What changed?',['The groups are tied','The total rose'],0,'Both have 10 and the total stays at 20.'],
    search:['How many middle checks are needed at most for seven sorted cards if the target is present?',['3','7'],0,'One check leaves three cards, another leaves one, and the last finds it.'],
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
      const steps=enrich?[['🌟',...stretch[k]]]:[...demos[k]];
      if(k==='robot'&&!enrich){
        const level=Activities.level(k);
        if(level>=2)steps.push(['Repeat 2 times · East · End repeat','How far east does this loop move?',['2 squares','1 square'],0,'Each pass moves one square east.']);
        if(level>=3)steps.push(['⭐ · ·\n🤖 🧱 ·','The sensor moves east if clear, otherwise north. Where does it go?',['East','North'],1,'The wall blocks east, so the robot goes north.']);
        if(level===4)steps.push(['Gems = 1 · 🤖💎','The robot collects a new gem. What does the counter show?',['2','1'],0,'Collect adds one to the gem count.']);
      }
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
