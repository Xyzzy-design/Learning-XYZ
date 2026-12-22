'use strict';
// The activity catalog, Coach and regular rounds share these definitions.
const MathLab=(()=>{
  const catalog={
    ...InteractiveMath.catalog,
    place:['🔢','Place Value Planet','Numbers','3445',['Digit values','Rounding','Larger numbers','Estimate sums'],
      'Find the value of a digit using its column. To round, look one place to the right. For estimates, round each number first.',
      'In 3,482 the 4 means 400. Rounded to the nearest hundred, 3,482 becomes 3,500.'],
    numbers:['🔎','Number Detective','Numbers','3445',['Equal groups','Factors and multiples','Primes and composites','Number patterns'],
      'Test equal groups with no leftovers. A prime has exactly two positive factors. A composite has more. For patterns, find the repeating rule.',
      'The factors of 12 are 1, 2, 3, 4, 6 and 12. Its first positive multiples are 12, 24 and 36.'],
    lab:['📏','Fraction Lab','Fractions','3445',['Number lines','Compare fractions','Mixed numbers','Multiply and divide'],
      'Use the marks between 0 and 1 or compare bars of equal length. Fill only the missing number. A mixed number combines wholes and a fraction.',
      'Seven thirds make two whole groups of three thirds with one third left. So 7/3 = 2 1/3.'],
    decimal:['🔹','Decimal Discovery','Fractions','4455',['Tenths and hundredths','Compare decimals','Add and subtract','Multiply and divide'],
      'Type the decimal value. Line up the decimal points to add or subtract. A zero at the end of the fractional part keeps the same value.',
      '0.7 = 0.70. That is five hundredths more than 0.65.'],
    cash:['🛒','Money Math','Everyday math','3455',['Count coins','Make change','Shopping totals','Budget for a trip'],
      'Work in dollars. Count the cents, then put two digits after the decimal point. These practice purchases never touch your money journal.',
      'Two $2.45 notebooks cost $4.90. Pay $5.00 and get $0.10 back.'],
    story:['🗺️','Word Problem Quest','Everyday math','3345',['One operation','Two steps','Interpret remainders','Multi-step planning'],
      'Read the final question first. Decide which quantities belong together. Check whether a leftover group needs another container. Type the number in the requested unit.',
      'For 53 students in vans with 8 seats, 6 vans seat only 48. The 5 remaining students need a seventh van.'],
    equation:['🗝️','Equation Escape','Challenges','3345',['Missing addends','Missing factors','Two-step equations','Group expressions'],
      'Find the missing whole number. Undo operations in reverse order and check both sides have the same value. Calculate inside parentheses first.',
      'In (□ + 3) × 4 = 28, divide 28 by 4 to get 7. Subtract 3 to find 4.']
  };
  const map=fn=>Object.fromEntries(Object.entries(catalog).map(([id,row])=>[id,fn(row,id)]));
  const games=map(([icon,title,,,levels])=>({icon,title,n:10,sub:levels.join(' · ')}));
  const rows=map(([icon,,section,grades,,how,example])=>[icon,section,grades,how,example]);
  const levels=map(r=>r[4]);
  // Keep the Coach's integer storage contract. One unit is a hundredth for decimal answers.
  const format=(p,value=p.ans)=>p.hundredths?(value/100).toFixed(2):String(value);
  const dec=n=>format({hundredths:true},n);
  function parse(p,raw){
    const s=raw.trim().replace(',','.');
    if(!p.hundredths)return /^\d{1,6}$/.test(s)?Number(s):null;
    if(!/^(?:\d{1,6}(?:\.\d{0,2})?|\.\d{1,2})$/.test(s))return null;
    const [whole,part='']=s.split('.');
    return Number(whole)*100+Number(part.padEnd(2,'0'));
  }
  function problem(text,ans,hint,method,options={}){
    return {text,ans,hint,method,...options};
  }
  function place(l,i){
    const unit=10**ri(1,l===1?2:l===2?3:4),n=ri(unit,l===1?999:l===2?9999:99999);
    const round=v=>Math.round(v/unit)*unit;
    if(l===4){
      const b=ri(unit,99999);
      return problem('Estimate '+n+' + '+b+'. Round each to the nearest '+unit+'.',round(n)+round(b),'Round the two amounts separately.',round(n)+' + '+round(b)+' gives the estimate.');
    }
    if(l===1||i%2===0){
      const digit=Math.floor(n/unit)%10;
      return problem('In '+n+', what is the value of the digit in the '+unit+'s place?',digit*unit,'Count columns from the right, starting with ones.',digit+' × '+unit+' gives its value.');
    }
    return problem('Round '+n+' to the nearest '+unit+'.',round(n),'Check the digit immediately to the right.',n+' lies between '+Math.floor(n/unit)*unit+' and '+(Math.floor(n/unit)+1)*unit+'. At halfway choose the higher value.');
  }
  function numbers(l,i){
    const a=ri(2,10),b=ri(2,10);
    if(l===1)return problem('How many groups of '+a+' make '+a*b+'?',b,'Count by '+a+'.','Divide '+a*b+' by '+a+'.');
    if(l===2&&i%2===0)return problem('Find the missing factor. '+a+' × ? = '+a*b,b,'A factor divides a product exactly.',a*b+' ÷ '+a+' gives the missing factor.');
    if(l===2)return problem('What positive multiple of '+a+' comes just after '+a*b+'?',a*(b+1),'Multiples are equally spaced.',a*b+' + '+a+' is the next multiple.');
    if(l===3){
      const prime=pick([2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97]);
      return problem('Which number is '+(i%2?'prime':'composite')+'?  '+shuffle([prime,a*b]).join(' or '),i%2?prime:a*b,'A prime has only 1 and itself as factors.',a*b+' = '+a+' × '+b+'. '+prime+' has only two factors.');
    }
    const series=Array.from({length:5},(_,j)=>i%2?a+j*b:a*2**j);
    return problem('Continue the pattern. '+series.slice(0,4).join(', ')+', ?',series[4],'Look for equal jumps or doubling.',i%2?'Add '+b+' each time.':'Double each term.');
  }
  function lab(l,i){
    const d=pick([2,3,4,6,8]),a=ri(1,d-1),b=ri(2,8);
    if(l===1)return problem('Where is the dot?  ?/'+d,a,'Count equal jumps from zero.','The line is split into '+d+' equal intervals.',{line:[a,d],signature:a});
    if(l===2){
      const e=pick([3,4,5,6,8,10,12].filter(v=>v!==d)),c=ri(1,e-1);
      return problem('Compare '+a+'/'+d+' and '+c+'/'+e+'. Enter 1 for left larger, 2 for right larger, 0 for equal.',a*e===c*d?0:a*e>c*d?1:2,'Compare the lengths of the shaded parts.','In '+d*e+'ths the numerators are '+a*e+' and '+c*d+'.',{bars:[[a,d],[c,e]]});
    }
    if(l===3){
      const n=b*d+a;
      return problem(i%2?n+'/'+d+' = ? '+a+'/'+d:b+' '+a+'/'+d+' = ?/'+d,i%2?b:n,'Each whole has '+d+' pieces.',b+' groups of '+d+' plus '+a+' makes '+n+' pieces.');
    }
    if(i%4===3)return problem(b+' × '+a+'/'+d+' = ?/'+d,b*a,'Add the same fraction once per group.',b+' groups of '+a+' pieces make '+b*a+' pieces.');
    if(i%4===0)return problem(b+' ÷ 1/'+d+' = ?',b*d,'Count how many unit fractions fit in each whole.',b+' wholes each have '+d+' pieces.');
    if(i%4===1)return problem('1/'+d+' ÷ '+b+' = 1/?',d*b,'Split one piece into '+b+' smaller equal pieces.','There are now '+d+' × '+b+' equal pieces per whole.');
    const c=ri(1,b-1);
    return problem(a+'/'+d+' × '+c+'/'+b+' = ?/'+(d*b),a*c,'Multiply the numerators, then the denominators.',a+' × '+c+' over '+d+' × '+b+'.');
  }
  function decimal(l,i){
    const a=ri(11,95),b=ri(2,9),c=ri(1,a-1),opt={hundredths:true};
    if(l===1){
      const n=i%2?b:a,d=i%2?10:100;
      return problem('Write '+n+'/'+d+' as a decimal.',n*(100/d),'Tenths are one place after the point. Hundredths are two.',n+' parts equal '+n*(100/d)+' hundredths.',opt);
    }
    if(l===2){
      const x=b*10,y=a===x?a+1:a;
      return problem('Type the '+(i%2?'larger':'smaller')+' decimal. 0.'+b+' or '+dec(y),i%2?Math.max(x,y):Math.min(x,y),'Compare equal numbers of decimal places.','Compare '+x+' and '+y+' hundredths.',opt);
    }
    if(l===3)return problem(dec(a+100)+' '+(i%2?'+':'−')+' '+dec(c)+' =',a+100+(i%2?c:-c),'Line up the points.',(a+100)+(i%2?' + ':' − ')+c+' hundredths.',opt);
    return problem(i%2?dec(a*b)+' ÷ '+b+' =':dec(a)+' × '+b+' =',i%2?a:a*b,'Work in hundredths first.',(i%2?a*b+' ÷ '+b:a+' × '+b)+' hundredths. Divide the result by 100.',opt);
  }
  function cash(l,i){
    const a=ri(2,6),b=ri(1,8),price=ri(101,899),budget=Math.ceil(price*a/500)*500+500;
    const q=(t,n,h,m)=>problem(t+' Answer in dollars.',n,h,m,{hundredths:true});
    if(l===1)return q(a+' quarters and '+b+' dimes. How much?',25*a+10*b,'A quarter is 25¢. A dime is 10¢.',a+' × 25 + '+b+' × 10 cents.');
    if(l===2)return q('Pay $10 for a $'+dec(price)+' book. How much change?',1000-price,'Subtract the cost from the payment.','1000 − '+price+' cents.');
    if(l===3)return q(a+' passes cost $'+dec(price)+' each. Find the total.',a*price,'Use equal groups.',a+' × '+price+' cents.');
    return q('You have $'+dec(budget)+'. Buy '+a+' tickets at $'+dec(price)+' each and a $'+dec(b*50)+' snack. How much remains?',budget-price*a-b*50,'Total the tickets before subtracting both costs.','Tickets cost $'+dec(a*price)+'. Subtract that and the snack from your budget.');
  }
  function story(l,i){
    const a=ri(3,9),b=ri(4,10),c=ri(1,Math.min(a,b)-1),n=a*b+c;
    if(l===1)return i%2?problem(a+' nests hold '+b+' eggs each. How many eggs?',a*b,'These are equal groups.',a+' × '+b+' eggs.'):problem(a*b+' shells go equally into '+a+' bags. How many per bag?',b,'Split into equal groups.','Divide '+a*b+' by '+a+'.');
    if(l===2&&i%2)return problem('A book has '+a*b+' pages. You read '+b+' pages each day for '+(a-1)+' days, then '+c+' more pages. How many pages remain?',b-c,'Find how many pages you have read.',(a-1)+' × '+b+' + '+c+' pages read. Subtract from '+a*b+'.');
    if(l===2)return problem('Ollie packs '+a+' trays of '+b+' apples and gives away '+c+'. How many apples remain?',a*b-c,'Find the starting total.',a+' × '+b+' = '+a*b+'. Subtract '+c+'.');
    if(l===3)return i%2?problem(n+' hikers ride in vans with '+a+' seats each. How many vans are needed?',b+1,'Every hiker needs a seat.',b+' full vans leave '+c+' hikers. Add one van.'):problem('Make teams of '+a+' from '+n+' players. How many full teams?',b,'Count complete teams only.',b+' teams use '+a*b+' players with '+c+' left.');
    const packs=ri(3,15);
    if(i%2)return problem('A garden has '+packs+' rows of '+b+' plants. Each plant needs '+a+' cups of water. You have already used '+c+' cups on the garden. How many more cups are needed?',packs*b*a-c,'Count plants, then find the total water needed.',packs*b+' plants need '+packs*b*a+' cups. Subtract '+c+'.');
    return problem('A club has '+packs+' boxes of '+a*b+' tiles. Set aside '+a*c+' tiles. Split the rest equally among '+a+' groups. How many tiles per group?',packs*b-c,'Multiply, subtract, then share.',packs*a*b+' − '+a*c+' = '+a*(packs*b-c)+'. Divide by '+a+'.');
  }
  function equation(l,i){
    const a=ri(2,10),b=ri(2,10),c=ri(2,9);
    if(l===1)return problem('? + '+a+' = '+(a+b),b,'Undo addition.',(a+b)+' − '+a);
    if(l===2)return problem(a+' × ? = '+a*b,b,'Undo multiplication.',a*b+' ÷ '+a);
    if(l===3)return problem(a+' × ? + '+c+' = '+(a*b+c),b,'Undo the addition first.','Subtract '+c+', then divide by '+a+'.');
    return problem('(? + '+a+') × '+c+' = '+(a+b)*c,b,'Undo the outside multiplication first.','Divide by '+c+', then subtract '+a+'.');
  }
  const generators={...InteractiveMath.generators,place,numbers,lab,decimal,cash,story,equation};
  function division(divisor,quotient,i){
    const rest=ri(1,divisor-1),n=divisor*quotient+rest;
    return problem(n+' ÷ '+divisor+(i%2?' = ? R '+rest:' = '+quotient+' R ?'),i%2?quotient:rest,
      'R means remainder. It must be smaller than '+divisor+'.',n+' = '+divisor+' × '+quotient+' + '+rest+'.',{divide:[n,divisor]});
  }
  function model(p,choose){
    if(p.diagram)return InteractiveMath.model(p.diagram,choose);
    if(p.line){
      const [n,d]=p.line;
      return el('div',{class:'line52',role:'img','aria-label':'Dot at jump '+n+' of '+d+' from zero'},
        ...Array.from({length:d+1},(_,i)=>el('span',{class:i===n?'dot52':''},i===0?'0':i===d?'1':'')));
    }
    if(p.fractionTokens&&!p.visual){
      const parts=p.fractionTokens.filter(token=>Number.isInteger(token.numerator)&&token.denominator<=12);
      if(parts.length)return model({bars:parts.map(f=>[f.numerator,f.denominator])});
    }
    if(p.bars){
      const bars=el('div',{class:'bars52'},...p.bars.map(([a,d])=>
      el('div',{class:'fraction-strip',role:'img','aria-label':a+' of '+d+' shaded',style:'grid-template-columns:repeat('+d+',1fr)'},
        ...Array.from({length:d},(_,j)=>el('span',{class:j<a?'shaded':''})))));
      if(choose){
        const labels=p.bars.map(pair=>pair.join('/'));
        bars.append(el('div',{class:'compare52'},...[1,0,2].map(n=>el('button',{type:'button',onclick:()=>choose(n)},n?labels[n-1]:'Equal'))));
      }
      return bars;
    }
    return null;
  }
  // Carry each remainder into the next column, including interior zeros.
  function columns(n,d){
    let rest=0;
    const steps=[...String(n)].map(digit=>{
      const partial=rest*10+Number(digit),q=Math.floor(partial/d);
      rest=partial-q*d;
      return {digit,partial,q,rest};
    });
    while(steps.length>1&&steps[0].q===0)steps.shift();
    return steps;
  }
  function work(p,assist){
    const [n,d]=p.divide,steps=columns(n,d);
    const panel=el('div',{class:'work52'}),feedback=el('small',{role:'status'});
    let index=0;
    const next=()=>{
      const s=steps[index];
      if(!s){
        panel.replaceChildren(el('strong',{},n+' ÷ '+d+' = '+Math.floor(n/d)+' R '+n%d),el('small',{},'Now fill the missing number above.'));
        return;
      }
      const input=el('input',{type:'text',inputmode:'numeric',maxlength:1,'aria-label':'Next quotient digit'});
      const history=steps.slice(0,index).map(t=>el('small',{},t.partial+' − '+t.q+' × '+d+' = '+t.rest));
      panel.replaceChildren(el('b',{},'Quotient · '+steps.map((t,i)=>i<index?t.q:'＿').join(' ')),...history,
        el('span',{},(index?'Bring down '+s.digit+'. ':'Start at the left. ')+'How many times does '+d+' fit into '+s.partial+'? Use 0 if needed.'),
        el('form',{onsubmit:e=>{
          e.preventDefault();
          if(p.solved||G?.over)return;
          if(!/^\d$/.test(input.value)||Number(input.value)!==s.q){
            feedback.textContent='Find the largest digit whose product with '+d+' stays at or below '+s.partial+'.';input.select();return;
          }
          feedback.textContent='';index++;next();
        }},input,el('button',{},'Check digit')),feedback);
      input.focus();
    };
    const button=el('button',{onclick:()=>{if(assist()){button.remove();next();}}},'Divide step by step');
    panel.append(button);return panel;
  }
  function tools(p){
    const game=G;
    function assist(){
      if(game!==G||game.over||p.solved)return false;
      if(!p.tries){
        startTimer();Coach.math(p,game.L,false,undefined,'hint');p.tries++;game.streak=0;updateScore();
      }
      return true;
    }
    const tip={add:'Start in the ones column. Trade ten ones for one ten.',sub:'Check each column. Trade a ten if you need more ones.',mul:'Break one factor into place values.',div:'Think about multiplication facts.',frac:'Check the denominator first.'};
    const hints=p.method?[p.hint,p.method]:[p.missing?'Use the inverse operation.':tip[p.op],p.hint];
    let stage=0;
    const button=el('button',{class:'hint52',onclick:()=>{
      if(!assist())return;
      p.hintEl.hidden=false;
      if(stage<2){
        p.hintEl.textContent='💡 '+hints[stage++];
        button.textContent=stage===1?'Next hint':'Show solution';
      }else{
        p.hintEl.replaceChildren(Coach.explanation(p));
        p.hintEl.firstChild.open=true;button.disabled=true;
      }
    }},'Hint');
    p.card.append(button);if(p.divide)p.card.append(work(p,assist));
  }
  return {model,tools,columns,catalog,games,rows,levels,generators,division,parse,format};
})();
