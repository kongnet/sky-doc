// The battle clock drives the effects. Pausing freezes both the fleet and the debris.
const impact = (() => {
  const canvas=document.getElementById('shots');
  const ctx=canvas.getContext('2d');
  const source=document.getElementById('source');
  const sky=document.getElementById('sky');
  const field=document.getElementById('field');
  const tau=Math.PI*2;
  const rand=(a,b)=>a+(b-a)*Math.random();
  const clamp=n=>Math.min(1,Math.max(0,n));
  let width=0,height=0,scale=1,shots=[];
  const animations=new Map();

  function pulse(el,frames,duration) {
    animations.get(el)?.cancel();
    const animation=el.animate(frames,{duration,easing:'ease-out'});
    animations.set(el,animation);
    animation.onfinish=()=>{if (animations.get(el)===animation) animations.delete(el);};
  }
  function clear() {
    shots=[];
    for (const a of animations.values()) a.cancel();
    animations.clear();
    ctx.clearRect(0,0,width,height);
  }
  function resize(w,h,ratio) {
    clear();
    width=w;height=h;scale=ratio;
    canvas.width=w*ratio;canvas.height=h*ratio;
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    ctx.scale(ratio,ratio);
  }
  function pause(on) {
    for (const a of animations.values()) on ? a.pause() : a.play();
  }

  // Render the actual letters once. The three interlocking pieces of each glyph
  // share the same fracture points, so at t=0 they reproduce the intact word.
  function fracture(label,center) {
    const font=getComputedStyle(label);
    const size=parseFloat(font.fontSize);
    const letters=[...label.children].filter(span=>!span.classList.contains('space'));
    const cell=Math.ceil(size*1.55);
    const atlas=document.createElement('canvas');
    const pixels=Math.ceil(cell*scale);
    atlas.width=pixels*letters.length;
    atlas.height=pixels*3;
    const ink=atlas.getContext('2d');
    ink.scale(pixels/cell,pixels/cell);
    ink.font=font.fontWeight+' '+font.fontSize+' '+font.fontFamily;
    const metrics=ink.measureText('Mg');
    const baseline=(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2 || size*.34;
    const pieces=[];
    const half=cell/2;
    letters.forEach((span,i)=>{
      const rect=span.getBoundingClientRect();
      const cx=rect.left+rect.width*.5,cy=rect.top+rect.height*.5;
      const joint=[rand(-.08,.08)*size,rand(-.1,.04)*size];
      const vertices=[
        [[-half,-half],[half,-half],[half,-.21*size],[.12*size,-.15*size],joint,[-.16*size,.02*size],[-half,.2*size]],
        [[-half,.2*size],[-.16*size,.02*size],joint,[.06*size,.17*size],[-.1*size,half],[-half,half]],
        [joint,[.12*size,-.15*size],[half,-.21*size],[half,half],[-.1*size,half],[.06*size,.17*size]]
      ];
      vertices.forEach((polygon,j)=>{
        ink.save();
        ink.translate(i*cell+half,j*cell+half);
        ink.beginPath();
        for (const [x,y] of polygon) ink.lineTo(x,y);
        ink.closePath();ink.clip();
        ink.fillStyle=['#ffffff','#65f4ff','#ffdf86'][j];
        ink.fillText(span.textContent,-rect.width/2,baseline);
        ink.restore();
        const power=Math.min(1.35,size/36);
        pieces.push({
          x:cx,y:cy,sx:i*pixels,sy:j*pixels,
          vx:(cx-center)*1.5+([-20,-140,140][j]+rand(-100,100))*power,
          vy:(j===0?rand(-355,-160):rand(-115,145))*power,
          spin:rand(-8,8),life:rand(.48,.76),delay:rand(.025,.065)
        });
      });
    });
    return {atlas,pieces,pixels,cell};
  }
  function fire(target,position,points,startX,startY,phase) {
    const kill=points>0;
    const label=target.label;
    const letter=label.children[position-1];
    const rect=(kill?label:letter).getBoundingClientRect();
    const contour=target.el.firstElementChild;
    const bounds=contour.getBoundingClientRect();
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
    const coreX=bounds.left+bounds.width/2,coreY=bounds.top+bounds.height*.52;
    const radius=kill ? Math.max(44,Math.min(130,bounds.width*1.38)) : Math.min(30,rect.height*.62);
    const sparks=Array.from({length:kill?58:9},(_,i)=>{
      const angle=rand(0,tau),speed=rand(1.1,5)*radius;
      const outer=kill && i%3===0;
      return {x:outer?coreX:x+(kill?rand(-.45,.45)*rect.width:0),y:outer?coreY:y,
        vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
        length:rand(.022,.073),life:kill?rand(.21,.64):rand(.09,.24),
        color:(kill?['#ff913d','#ffe182','#fff7ec','#84eeff']:['#81ffff','#eaffff','#45a4ff'])[i% (kill?4:3)]};
    });
    if (kill) {
      const shake=['0 0','-4px 3px','3px -2px','-2px -1px','1px 1px','0 0'];
      pulse(field,shake.map(translate=>({translate})),185);
      pulse(sky,shake.map(translate=>({translate,scale:'1.016'})),185);
    } else {
      pulse(contour,[{scale:1},{scale:.86,translate:'0 -4px',filter:'brightness(2.6)'},{scale:1.045},{scale:1}],163);
      pulse(letter,[{scale:1.5,color:'#fff',textShadow:'0 0 16px cyan'},{scale:1}],161);
    }
    const push=kill?11:4;
    pulse(source,[{translate:'0 0'},{translate:'0 '+push+'px',offset:.2},{translate:'0 -2px'},{translate:'0 0'}],kill?218:115);
    // Effects are capped separately from gameplay. A burst of input can't stall typing.
    if (shots.length>=8) shots.shift();
    shots.push({age:0,x,y,coreX,coreY,startX,startY,points,radius,sparks,
      model:target.el.dataset.model,diameter:bounds.width,phase,
      debris:kill ? fracture(label,x) : null});
  }

  function flash(x,y,r,warm,alpha) {
    if (alpha<=0) return;
    ctx.globalAlpha=alpha;
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#fff');
    glow.addColorStop(.14,warm?'#fff2b8':'#b2ffff');
    glow.addColorStop(.4,warm?'#ff803490':'#19bfff88');
    glow.addColorStop(1,warm?'#ef335000':'#0080af00');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function beam(s,t) {
    const u=t/(s.points ? .155 : .105);
    if (u>=1) return;
    const fromX=s.startX+(s.x-s.startX)*u*u;
    const fromY=s.startY+(s.y-s.startY)*u*u;
    ctx.beginPath();ctx.moveTo(fromX,fromY);ctx.lineTo(s.x,s.y);
    const power=s.points?1.6:1;
    for (const [width,color,alpha] of [[15,'#1b86ff',.2],[6,'#36cdff',.65],[2,'#edffff',1]]) {
      ctx.lineWidth=width*power;ctx.strokeStyle=color;
      ctx.globalAlpha=(1-u)*alpha;ctx.stroke();
    }
    flash(s.startX,s.startY,power*23,false,1-u);
  }
  function explosion(s,t,scoreLimit) {
    const r=s.radius;
    const shock=clamp(t/.44);
    curves.dissolve(ctx,s,t);
    flash(s.coreX,s.coreY,r*1.03,true,clamp(1-t/.34)**1.6);
    flash(s.x,s.y,r*.73,true,clamp(1-t/.25)**2);
    if (shock<1) {
      ctx.globalAlpha=(1-shock)**2;
      const size=r*(1-(1-shock)**3);
      ctx.lineWidth=1+4*(1-shock);
      ctx.strokeStyle='#ffc367';
      ctx.beginPath();ctx.arc(s.coreX,s.coreY,size,0,tau);ctx.stroke();
      ctx.strokeStyle='#fff8d4';
      ctx.lineWidth=1.4;
      ctx.beginPath();ctx.ellipse(s.x,s.y,1.4*size,size*.29,0,0,tau);ctx.stroke();
    }
    const {atlas,pieces,pixels,cell}=s.debris;
    ctx.globalCompositeOperation='source-over';
    for(const p of pieces) {
      const a=Math.max(0,t-p.delay);
      if(a>=p.life) continue;
      const travel=(1-Math.exp(-2.4*a))/2.4;
      ctx.save();
      ctx.translate(p.x+p.vx*travel,p.y+p.vy*travel+385*a*a);
      ctx.rotate(p.spin*a);
      const shrink=1-.45*a/p.life;
      ctx.scale(shrink,shrink);
      ctx.globalAlpha=clamp((1-a/p.life)*1.85);
      ctx.drawImage(atlas,p.sx,p.sy,pixels,pixels,-cell*.5,-cell*.5,cell,cell);
      ctx.restore();
    }
    ctx.globalAlpha=clamp((.97-t)*3);
    ctx.fillStyle='#ffde8d';
    ctx.font='800 '+Math.min(26,Math.max(16,r*.24))+'px Arial';
    ctx.textAlign='center';
    const scoreY=Math.min(scoreLimit,height*.81,s.y+r*.96-38*t);
    const scoreX=s.x+(s.x>width/2?-1:1)*(scoreY<s.y+60 ? r*.98 : 0);
    ctx.fillText('+'+s.points,scoreX,scoreY);
  }
  function paint(dt,scoreLimit=height) {
    if (!shots.length) return;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    for (const s of shots) {
      const t=s.age+=dt/1000;
      ctx.globalCompositeOperation='lighter';
      beam(s,t);
      if (!s.points) flash(s.x,s.y,s.radius,false,clamp(1-t/.17));
      ctx.lineWidth=s.points?2:1.5;
      for (const p of s.sparks) {
        if (t>=p.life) continue;
        const a=t*(1-.32*t/p.life);
        const b=Math.max(0,a-p.length*(1-t/p.life));
        ctx.globalAlpha=1-(t/p.life)**2;
        ctx.strokeStyle=p.color;
        ctx.beginPath();ctx.moveTo(p.x+p.vx*b,p.y+p.vy*b+120*t*t);
        ctx.lineTo(p.x+p.vx*a,p.y+p.vy*a+120*t*t);ctx.stroke();
      }
      if (s.points) explosion(s,t,scoreLimit);
    }
    ctx.restore();
    shots=shots.filter(s=>s.age<(s.points?1:.25));
  }
  return {resize,clear,fire,paint,pause};
})();
