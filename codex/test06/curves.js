// Each shape is the envelope of ellipses whose centers travel around a circle.
// Half-integer spin ratios close the family at the end of each revolution.
const curves=(()=>{
  const tau=2*Math.PI;
  const forms={
    triad:{spin:-.5,tilt:-.72,r:.53,a:.46,b:.16,colors:['#ff8056','#ffe49b','#ff9350']},
    fold:{spin:-1,tilt:1.57,r:.53,a:.47,b:.16,colors:['#9565ff','#f6a5ff','#9850ff']},
    twist:{spin:2,tilt:.94,r:.5,a:.5,b:.21,colors:['#368dff','#7afffb','#15baff']},
    source:{spin:1,tilt:1.02,r:.58,a:.45,b:.23,colors:['#347aff','#b1feff','#618eff']}
  };
  function rings(ctx,model,phase,density,burst=0) {
    const {spin,tilt,r,a,b,colors}=forms[model];
    const spread=tilt+.21*Math.sin(phase*1.35);
    const gradient=ctx.createLinearGradient(-.4,-1,.5,1);
    colors.forEach((color,i)=>gradient.addColorStop(i*.5,color));
    ctx.strokeStyle=gradient;
    ctx.globalCompositeOperation='lighter';
    ctx.lineWidth=1.05/density;
    for(let j=0;j<density;j++) {
      const u=j*tau/density;
      const angle=u+phase*.31;
      const orbit=r+burst*(.46+.17*Math.cos(j*7));
      const rotation=u*spin+spread+phase*.31+burst*(j%2?1:-1);
      ctx.beginPath();
      ctx.ellipse(orbit*Math.cos(angle),orbit*Math.sin(angle),a,b,rotation,0,tau);
      ctx.globalAlpha=(.48+.20*Math.sin(phase*2+u*2))*(1-burst*.92);
      ctx.stroke();
    }
  }
  const frames=new WeakMap();
  function render(canvas,model,time,charge=0) {
    const tick=Math.floor(time/40);
    const last=frames.get(canvas);
    if (last && last.tick===tick && last.charge===charge) return;
    frames.set(canvas,{tick,charge});
    const ctx=canvas.getContext('2d');
    const source=model==='source';
    const phase=time*.00083;
    const radius=canvas.width*.46;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(canvas.width/2,canvas.height/2);
    ctx.scale(radius,radius);
    const color=forms[model].colors[0];
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,color+'66');
    glow.addColorStop(.53,color+'22');
    glow.addColorStop(1,color+'00');
    ctx.fillStyle=glow;
    ctx.fillRect(-1,-1,2,2);
    rings(ctx,model,phase+charge*.75,source?50:34);
    ctx.globalAlpha=1;
    if (source) {
      ctx.rotate(phase*.68);
      ctx.strokeStyle='#90deffbc';
      ctx.lineWidth=.012;
      ctx.beginPath();ctx.arc(0,0,1,0,tau);ctx.stroke();
      for(let i=0;i<3;i++){
        ctx.rotate(tau/3);
        ctx.fillStyle='#e8ffff';
        ctx.beginPath();ctx.arc(1,0,.036,0,tau);ctx.fill();
      }
    }
    const flare=ctx.createRadialGradient(0,0,0,0,0,.3);
    flare.addColorStop(0,'#ffffff');
    flare.addColorStop(.16,'#fffdec');
    flare.addColorStop(.35,color+'ca');
    flare.addColorStop(1,color+'00');
    ctx.fillStyle=flare;
    ctx.fillRect(-.3,-.3,.6,.6);
    if (source) {
      ctx.fillStyle='#c6ffffb0';
      ctx.fillRect(-.28,-.006,.56,.012);
      ctx.fillRect(-.006,-.28,.012,.56);
    }
    ctx.restore();
  }
  function dissolve(ctx,s,t) {
    if (t>.55) return;
    const burst=1-(1-t/.55)**2;
    const size=s.diameter*(.46+burst*.78);
    ctx.save();
    ctx.translate(s.coreX,s.coreY);
    ctx.scale(size,size);
    rings(ctx,s.model,s.phase,34,burst);
    ctx.restore();
  }
  // Two banks of flowing contours meet below the play area.
  function horizon(ctx,width,top,height,time) {
    const phase=time*.00046;
    ctx.save();
    ctx.translate(0,top);
    ctx.globalCompositeOperation='lighter';
    const gradient=ctx.createLinearGradient(0,0,width,0);
    gradient.addColorStop(0,'#4da5ff');
    gradient.addColorStop(.32,'#917aff');
    gradient.addColorStop(.5,'#47e7ff');
    gradient.addColorStop(.72,'#388aff');
    gradient.addColorStop(1,'#a277ff');
    ctx.strokeStyle=gradient;
    ctx.lineWidth=.9;
    for(let j=0;j<36;j++){
      const f=j/35;
      const drift=Math.sin(phase+f*2.7);
      ctx.beginPath();
      ctx.moveTo(-5,height*(.46+.46*drift));
      ctx.bezierCurveTo(width*.20,height*(1.8-2*f),width*.34,height*(-.95+1.72*f),width*.5,height*(.48+.1*drift));
      ctx.bezierCurveTo(width*.66,height*(1.88-1.98*f),width*.80,height*(-.98+2*f),width+5,height*(.54-.49*drift));
      ctx.globalAlpha=.09+.24*Math.pow(Math.cos(f*5+phase),6);
      ctx.stroke();
    }
    ctx.restore();
  }
  return {render,dissolve,horizon};
})();
