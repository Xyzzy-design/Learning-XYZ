'use strict';
const InteractiveMath=(()=>{
  const catalog={
    geometry:['📐','Geometry Galaxy','Space & shape','3445',['Count sides','Angle measures','Lines of symmetry','Missing angles'],
      'Trace around a regular shape to count sides. On an angle fan each gap is 15°. A line of symmetry folds a shape onto itself.','A square has four mirror lines, two through opposite corners and two through opposite side centers.'],
    measure:['📏','Measurement Masters','Everyday math','3345',['Read a ruler','Mass and capacity','Convert units','Multi-step measures'],
      'Subtract the start mark from the end mark. For conversions, express both amounts in the same unit before combining them.','2 liters and 350 milliliters make 2 × 1,000 + 350 = 2,350 milliliters.'],
    clock:['🕒','Time Traveler','Everyday math','3345',['Read clocks','Elapsed minutes','Plan a schedule','Find departure time'],
      'The long blue hand shows minutes. Count five minutes per number. Move forward for elapsed time and backward to find a start time.','From 9:45 to 10:20 is 15 minutes to the hour plus 20 more, or 35 minutes.'],
    coords:['📍','Coordinate Quest','Space & shape','5555',['Plot points','Read points','Move a point','Compare distances'],
      'Start at (0, 0) in the lower left. Move right along x, then up along y. Tap a point or type the requested number.','To plot (3, 2), move right three and up two. Moving one more step up changes only y.'],
    build:['🏗️','Area & Volume Builder','Space & shape','3355',['Tile a rectangle','Trace the perimeter','Stack unit cubes','Combine solids'],
      'Tap cells to build a rectangle from above. For volume, tap again to add a cube to a stack. Tap past the maximum to clear it. Use the preview to see your build and enter your answer.','A 3 by 2 rectangle covers 6 squares and has perimeter 10. Two layers contain 12 unit cubes.'],
    graphs:['📊','Graph Explorer','Data & graphs','3345',['Read tables','Picture graphs','Scaled bars','Line plots'],
      'Read labels and the key before counting. Multiply marks by the scale. In a line plot each × represents one observation.','With a key of 2 books per dot, three dots represent 6 books.']
  };
  const task=(diagram,text,ans,hint,method)=>({diagram,text,ans,hint,method});
  const time=m=>((Math.floor(m/60)%12)||12)+':'+String(m%60).padStart(2,'0');
  const generators={
    geometry(l,i){
      const n=ri(3,12),angle=15*ri(1,11);
      if(l===1||l===3){
        const side=l===1,name=['triangle','square','pentagon','hexagon','heptagon','octagon','nonagon','decagon','11-sided polygon','dodecagon'][n-3];
        return task([0,n,ri(0,5)],side?'How many sides?':'How many mirror lines does this regular shape have?',n,
          side?'Trace each edge once.':'Each vertex starts one line. Even-sided shapes also have lines between side centers.',
          side?'This '+name+' has '+n+' corners and just as many edges.':n%2?'Each of the '+n+' corners lines up with an opposite midpoint.':n/2+' corner pairs and '+n/2+' pairs of side centers.');
      }
      const total=l===4?(i%2?180:90):0,a=total===90?15*ri(1,5):angle;
      return task([1,a],total?'How many more degrees make '+total+'°?':'Each gap is 15°. How many degrees are marked in blue?',total?total-a:a,
        'Count spaces from the horizontal ray, then multiply by 15.',a/15+' × 15 = '+a+'°.'+(total?' Subtract that from '+total+'°.':''));
    },
    measure(l,i){
      if(l===1){
        const a=ri(0,5),b=ri(a+1,12);
        return task([2,a,b],'How long is the blue strip in cm?',b-a,'Find both ends on the ruler.',b+' − '+a+' = '+(b-a)+' cm.');
      }
      const [big,small,k]=[['kg','g',1000],['L','mL',1000],['m','cm',100],['ft','in',12]][i%(l===2?2:4)];
      const n=ri(1,9),extra=l===2?0:ri(1,k-1),used=l===4?ri(1,k):0;
      return task([3],n+' '+big+(extra?' and '+extra+' '+small:'')+(used?' minus '+used+' '+small:'')+'. How many '+small+'?',n*k+extra-used,
        '1 '+big+' = '+k+' '+small+'.',n+' × '+k+' + '+extra+' − '+used+' = '+(n*k+extra-used)+' '+small+'.');
    },
    clock(l,i){
      const m=ri(84,115)*5,d=ri(2,19)*5,rest=ri(1,5)*5;
      if(l===1)return task([4,m],'How many minutes past the hour?',m%60,'Follow the long hand.',m%60/5+' groups of five minutes.');
      if(l===4)return task([4,m+d],'Arrive at '+time(m+d)+' after '+d+' minutes. How many minutes past the hour did you leave?',m%60,'Count back from arrival.',time(m+d)+' minus '+d+' minutes gives '+time(m)+'.');
      const wait=l===3?rest:0;
      return task([4,m],time(m)+' to '+time(m+d+wait)+(wait?' with a '+wait+' minute break':'')+'. How many active minutes?',d,
        'Count forward, then remove any break.',(d+wait)+' minutes total minus '+wait+' minutes off.');
    },
    coords(l,i){
      const x=ri(0,5),y=ri(0,5),vertical=i%2;
      const u=(x+ri(1,5))%6,v=(y+ri(1,5))%6;
      const move=l===3,axis=vertical?'y':'x',a=vertical?y:x,b=vertical?v:u;
      if(l===1)return task([5,x,y,l],'Tap ('+x+', '+y+') or type the number on that square.',y*6+x,'Move right first, then up.','Move right '+x+' and up '+y+' to tile '+(y*6+x)+'.');
      if(l===4)return task([5,x,y,l,u,v],'How many steps between the dots using only horizontal and vertical moves on a shortest path?',Math.abs(x-u)+Math.abs(y-v),'Add the two gaps.',Math.abs(x-u)+' across and '+Math.abs(y-v)+' up or down.');
      return task([5,x,y,l,vertical],(move?'Move '+Math.abs(b-a)+' steps '+(vertical?(b>a?'up':'down'):(b>a?'right':'left'))+'. ':'')+'What is the '+axis+' coordinate?',move?b:a,
        'Read '+axis+' on the '+(vertical?'vertical':'horizontal')+' axis.',move?'Start at '+a+' and change by '+(b-a)+'.':'The dot is at ('+x+', '+y+').');
    },
    build(l){
      const w=ri(2,5),h=ri(1,5),z=l<3?1:ri(2,3),extra=l===4?ri(1,w-1):0;
      return task([6,w,h,z,extra],w+' wide × '+h+' deep'+(l>2?' × '+z+' high':'')+(extra?'. Add one more layer over the left '+extra+(extra===1?' column':' columns'):'')+'. Find '+['area in squares','perimeter in units','volume in cubes','total cubes'][l-1]+'.',
        l===2?2*(w+h):(w*z+extra)*h,'Build the base first. '+(l===2?'Trace the outside edges.':'Count one layer at a time.'),
        l===2?'Add '+w+' + '+h+' + '+w+' + '+h+'.':w+' × '+h+' × '+z+(extra?' + '+extra+' × '+h:'')+'.');
    },
    graphs(l,i){
      const values=Array.from({length:4},()=>ri(1,6)),k=[1,2,5,1][l-1],a=i%4,b=(a+1)%4;
      const labels=l===4?['¼','½','¾','1']:['Fox','Owl','Cat','Dog'];
      const both=l>=3;
      return task([7,l,...values],l===4?'How many ribbons measure '+labels[a]+' or '+labels[b]+' inch?':'How many votes for '+labels[a]+(both?' and '+labels[b]+' combined':'')+'?',
        (values[a]+(both?values[b]:0))*k,'Read the key, then count the marks for each requested label.',
        (both?'('+values[a]+' + '+values[b]+')':values[a])+' × '+k+'.');
    }
  };
  function valid(d){
    if(!Array.isArray(d)||!d.every(Number.isInteger)||d.some(v=>v<0||v>900))return false;
    const [kind,a,b,c,e]=d;
    return [()=>a>=3&&a<=12,()=>a>=15&&a<=165,()=>a<b&&b<=12,()=>true,()=>a<720,
      ()=>a<=5&&b<=5&&c>=1&&c<=4&&d.slice(4).every(n=>n<=5),
      ()=>a>=2&&a<=5&&b>=1&&b<=5&&c>=1&&c<=3&&e<a,
      ()=>a>=1&&a<=4&&d.length===6&&d.slice(2).every(n=>n<=6)][kind]?.()===true;
  }
  function model(d,choose){
    if(!valid(d))return null;
    const [kind,a,b,c,e,f]=d,box=el('div',{class:'model54'});
    const button=(s,fn)=>el('button',{type:'button',onclick:fn},s);
    if(kind===3)return null;
    if(kind===7){
      const names=a===4?['¼','½','¾','1']:['Fox','Owl','Cat','Dog'];
      box.append(el('strong',{},['Votes','● = 2 votes','One bar segment = 5 votes','× = one ribbon · inches'][a-1]));
      const chart=el('div',{class:a===4?'plot54':'table54'});
      d.slice(2).forEach((n,i)=>chart.append(el('div',{},el('b',{},names[i]),el('span',{},a===1?n:['','','●','▉','×'][a].repeat(n)))));
      box.append(chart);return box;
    }
    if(kind===5){
      const grid=el('div',{class:'points54'});
      for(let y=5;y>=0;y--){
        grid.append(el('b',{},y));
        for(let x=0;x<6;x++){
          const mark=(c!==1&&x===a&&y===b)||(c===4&&x===e&&y===f);
          const tile=button(mark?'●':c===1?y*6+x:'·',()=>{
            if(c===1&&grid.closest('.prob.ok'))return;
            grid.querySelectorAll('button').forEach(v=>v.classList.remove('on54'));
            tile.classList.add('on54');status.textContent='('+x+', '+y+')';
            if(c===1)choose?.(y*6+x);
          });
          if(c===1)tile.dataset.plot='true';
          tile.setAttribute('aria-label','x '+x+' y '+y);grid.append(tile);
        }
      }
      const status=el('small',{role:'status'},'y ↑   x →');
      grid.append(el('b',{},''),...[0,1,2,3,4,5].map(n=>el('b',{},n)));
      box.append(grid,status);return box;
    }
    const canvas=el('canvas',{width:540,height:300,role:'img'});
    box.append(canvas);
    const ctx=canvas.getContext('2d'),blue='#1763c8',ink='#18395c';
    ctx.scale(2,2);ctx.lineCap='round';ctx.textAlign='center';ctx.font='bold 13px sans-serif';
    function line(x,y,u,v,color=ink,w=2){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
    }
    function polygon(points,color){
      ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();
      ctx.fillStyle=color;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke();
    }
    const point=(angle,r)=>[135+r*Math.cos(angle),75+r*Math.sin(angle)];
    if(kind===0){
      polygon(Array.from({length:a},(_,i)=>point(i*2*Math.PI/a+b*.1,68)),'#88dfcd');
      canvas.setAttribute('aria-label','Regular polygon with '+a+' corners');
    }
    if(kind===1){
      for(let i=0;i<=12;i++){
        const t=i*Math.PI/12;
        line(135,134,135+119*Math.cos(t),134-119*Math.sin(t),i===0||i*15===a?blue:'#b2c5db',i===0||i*15===a?4:1);
      }
      canvas.setAttribute('aria-label','Two rays separated by '+a/15+' intervals of 15 degrees');
    }
    if(kind===2){
      ctx.fillStyle=blue;ctx.fillRect(15+a*20,47,(b-a)*20,22);
      line(15,72,255,72);
      for(let i=0;i<=12;i++){line(15+i*20,72,15+i*20,86);ctx.fillText(i,15+i*20,103);}
      canvas.setAttribute('aria-label','Strip from '+a+' to '+b+' cm');
    }
    if(kind===4){
      const tick=n=>n*Math.PI/30-Math.PI/2;
      for(let i=1;i<=60;i++){
        line(...point(tick(i),i%5?68:65),...point(tick(i),70),ink,1);
        if(!(i%5))ctx.fillText(i/5,...point(tick(i),55).map((v,j)=>v+j*4));
      }
      line(135,75,...point(tick(a/12),34),ink,6);line(135,75,...point(tick(a),49),blue,3);
      canvas.setAttribute('aria-label','Clock showing '+time(a));
    }
    if(kind===6){
      const cells=Array(a*b).fill(0),grid=el('div',{class:'tiles54',style:'--cols:'+a}),status=el('small',{role:'status'});
      function paint(){
        ctx.clearRect(0,0,270,150);
        let ready=true;
        cells.forEach((h,i)=>{
          const col=i%a,row=Math.floor(i/a),target=c+Number(col<e);
          const tile=grid.children[i];tile.textContent=h||'·';tile.classList.toggle('on54',!!h);
          tile.setAttribute('aria-label','Column '+(col+1)+' row '+(row+1)+' height '+h);
          if(h!==target)ready=false;
          const x=135+(col-row-(a-b)/2)*20,y=65+(col+row)*8;
          for(let j=0;j<=h;j++){
            const t=y-j*13;
            if(j){
              polygon([[x-20,t],[x,t+8],[x,t+21],[x-20,t+13]],'#4393df');
              polygon([[x,t+8],[x+20,t],[x+20,t+13],[x,t+21]],'#2869ad');
            }
            polygon([[x-20,t],[x,t-8],[x+20,t],[x,t+8]],j?'#83e3da':'#eff6ff');
          }
        });
        status.textContent=ready?'✓ Built! Enter your answer.':'Tap to build · '+(c===1?'one layer':'numbers show height');
        canvas.setAttribute('aria-label','Stack heights by row '+cells.join(', '));
      }
      cells.forEach((_,i)=>grid.append(button('',()=>{cells[i]=(cells[i]+1)%(c+1+Number(e>0));paint();})));
      box.append(grid,status,button('Reset build',()=>{cells.fill(0);paint();}));paint();
    }
    return box;
  }
  return {catalog,generators,model,valid};
})();
