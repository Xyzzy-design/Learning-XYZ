'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
function lesson(store=new Map()){
  let seed=2149;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const c=vm.createContext({S:{level:1},AppStore:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    pick:items=>items[Math.floor(random()*items.length)],ri:(a,b)=>a+Math.floor(random()*(b-a+1)),
    shuffle:items=>items.sort(()=>random()-.5),el:(tag,props,...kids)=>({tag,props,kids})});
  for(const file of ['js/subjects/interactive.js','js/subjects/math-lab.js','js/subjects/math.js','js/subjects/coding-lab.js','js/subjects/coding.js','js/features/coach.js'])
    vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
  return vm.runInContext('({MathLab,GAMES,makeRound,Coach,mathRoundSeconds,mathRecordKey})',c);
}
test('All 19 math games generate playable rounds at four levels with explanations and timers',()=>{
  const {MathLab:m,GAMES,makeRound,Coach,mathRoundSeconds,mathRecordKey}=lesson();
  assert.equal(Object.keys(GAMES).length,19);
  for(const id of Object.keys(GAMES))for(let l=1;l<=4;l++){
    assert.match(mathRecordKey(id,l),/^\w+-[1-4]-r/);
    for(let i=0;i<12;i++){
      const round=makeRound(id,l);
      assert.equal(round.length,id==='mix'?20:10);
      assert(mathRoundSeconds(round,l)>0);
      for(const p of round){
        assert(Number.isSafeInteger(p.ans)&&p.ans>=0&&p.ans<1e6,p.text);
        assert.equal(m.parse(p,m.format(p)),p.ans,p.text);
        assert(!/undefined|NaN/.test(JSON.stringify(Coach.explanation(p))),p.text);
        if(p.op==='mul')assert.equal(p.ans,p.missing?p.operands[0]:p.operands[0]*p.operands[1]);
        if(p.op==='add'||p.op==='sub'){
          const [a,b]=p.operands;
          assert.equal(p.ans,p.text.startsWith('?')?a:p.op==='add'?a+b:a-b);
        }
        if(p.divide){
          const [n,d]=p.divide;
          assert.equal(p.ans,p.text.endsWith('R ?')?n%d:Math.floor(n/d));
        }
      }
    }
  }
});
test('Decimal inputs are validated, compared and displayed using integer hundredths',()=>{
  const {MathLab:m}=lesson(),p={hundredths:true};
  for(const input of ['0.3','.30','0,30','00.30'])assert.equal(m.parse(p,input),30);
  for(const input of ['','.','5.005','3e1','-1','5.4.1'])assert.equal(m.parse(p,input),null);
  assert.equal(m.parse({},'1.5'),null);
  assert.equal(m.format(p,9),'0.09');
  for(let n=0;n<=10000;n++)assert.equal(m.parse(p,m.format(p,n)),n);
});
test('Long division recomposes quotient and remainder including internal zeros',()=>{
  const {MathLab:m}=lesson();
  for(let n=1;n<5000;n+=7)for(let d=1;d<=49;d++){
    const steps=m.columns(n,d);
    const q=Number(steps.map(t=>t.q).join('')),r=steps.at(-1).rest;
    assert.equal(q*d+r,n);
    assert(steps.every(t=>t.rest<d&&t.rest>=0&&t.q<=9&&t.q*d+t.rest===t.partial));
  }
});
test('Fractions use equivalent scaling, exact comparisons and meaningful number lines',()=>{
  const {makeRound}=lesson();
  for(let l=1;l<=4;l++)for(let i=0;i<50;i++){
    for(const p of makeRound('lab',l)){
      if(p.line)assert.equal(p.ans,p.line[0]);
      if(p.bars){
        const [[a,b],[c,d]]=p.bars;
        assert.equal(p.ans,a/b===c/d?0:a/b>c/d?1:2);
      }
    }
    for(const p of makeRound('frac',l)){
      if(p.visual){assert.equal(p.visual.shaded,p.ans);continue;}
      const [a,op,b]=p.fractionTokens,den=p.fractionTokens.at(-1).denominator;
      assert.equal(p.ans,a.numerator*(den/a.denominator)+(op==='='?0:(op==='+'?1:-1)*b.numerator*(den/b.denominator)));
    }
  }
});
test('All new skills, comparison models, decimal mistakes and old problems survive review reload',()=>{
  const store=new Map(),{MathLab:m,makeRound,Coach}=lesson(store);
  const list=[...Object.keys(m.games).map(id=>makeRound(id,2)[0]),makeRound('lab',1)[0],makeRound('add',1)[0],makeRound('frac',1)[0],makeRound('div',4)[0]];
  for(const p of list)Coach.math(p,2,false,20000);
  const restored=lesson(store).Coach;
  assert.equal(restored.pending,list.length);
  for(const p of list)restored.math(p,2,true);
  assert.equal(lesson(store).Coach.pending,0);
});
test('Shopping, decimal operations and word problems agree with the quantities displayed',()=>{
  const {makeRound}=lesson();
  for(let i=0;i<40;i++)for(let l=1;l<=4;l++){
    for(const p of makeRound('cash',l)){
      const [a,b,c,d]=p.text.match(/\d+(?:\.\d+)?/g).map(Number);
      const result=[0,(25*a+10*b)/100,a-b,a*b,a-b*c-d][l];
      assert.equal(Math.round(100*result),p.ans,p.text);
    }
    for(const p of makeRound('decimal',l)){
      const [a,b]=p.text.match(/\d+(?:\.\d+)?/g).map(Number);
      const result=[0,a/b,p.text.includes('larger')?Math.max(a,b):Math.min(a,b),p.text.includes('+')?a+b:a-b,p.text.includes('×')?a*b:a/b][l];
      assert.equal(Math.round(result*100),p.ans,p.text);
    }
    for(const p of makeRound('story',l)){
      const [a,b,c,d]=p.text.match(/\d+/g).map(Number);
      const result=[0,p.text.includes('nests')?a*b:a/b,p.text.includes('book')?a-b*c-d:a*b-c,p.text.includes('vans')?Math.ceil(a/b):Math.floor(b/a),p.text.includes('garden')?a*b*c-d:(a*b-c)/d][l];
      assert.equal(result,p.ans,p.text);
    }
  }
});
test('Number theory, place value and equation solutions satisfy the displayed problems',()=>{
  const {makeRound}=lesson();
  for(let i=0;i<35;i++)for(let l=1;l<=4;l++){
    for(const p of makeRound('equation',l)){
      const [a,b,c]=p.text.match(/\d+/g).map(Number);
      assert.equal([0,p.ans+a,a*p.ans,a*p.ans+b,(p.ans+a)*b][l],l<=2?b:c,p.text);
    }
    for(const p of makeRound('place',l)){
      const [a,b,c]=p.text.match(/\d+/g).map(Number);
      const expected=p.text.startsWith('In')?Math.floor((a%(10*b))/b)*b:l===4?Math.floor((a+c/2)/c)*c+Math.floor((b+c/2)/c)*c:Math.floor((a+b/2)/b)*b;
      assert.equal(p.ans,expected,p.text);
    }
    for(const p of makeRound('numbers',l)){
      const [a,b,c,d]=p.text.match(/\d+/g).map(Number);
      if(l===3){
        assert([a,b].includes(p.ans));
        const prime=!Array.from({length:p.ans-2},(_,j)=>j+2).some(f=>p.ans%f===0);
        assert.equal(prime,p.text.includes('prime'));
      }else if(l===4)assert.equal(p.ans,d-c===c-b?2*d-c:2*d);
      else assert.equal(p.ans,p.text.includes('multiple')?a+b:b/a);
    }
  }
});

test('V54 short lessons build only the requested problems and keep diagram answers consistent',()=>{
  const {makeRound}=lesson();
  for(const id of ['geometry','measure','clock','coords','build','graphs'])for(let level=1;level<=4;level++){
    assert.equal(makeRound(id,level,1).length,1);
    for(let round=0;round<8;round++)for(const p of makeRound(id,level,5)){
      const [kind,a,b,c,e,f]=p.diagram;
      if(kind===0)assert.equal(p.ans,a);
      if(kind===1)assert.equal(level===2?p.ans:p.ans+a,level===2?a:p.text.includes('180°')?180:90);
      if(kind===2)assert.equal(p.ans,b-a);
      if(kind===4&&level===1)assert.equal(p.ans,a%60);
      if(kind===5&&level===1)assert.equal(p.ans,b*6+a);
      if(kind===5&&level===4)assert.equal(p.ans,Math.abs(a-e)+Math.abs(b-f));
      if(kind===6)assert.equal(p.ans,level===2?2*a+2*b:a*b*c+b*e);
      if(kind===7){
        const values=[b,c,e,f],labels=level===4?['¼','½','¾','1']:['Fox','Owl','Cat','Dog'];
        const sum=values.reduce((s,n,i)=>s+(p.text.includes(labels[i])?n:0),0);
        assert.equal(p.ans,sum*[1,2,5,1][level-1],p.text);
      }
    }
  }
});
