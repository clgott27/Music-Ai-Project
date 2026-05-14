import { VIBES } from '../data/vibes.js';

const _def = VIBES.neutral.visual;

export class Visual2D {
  constructor(canvas, sceneId = 'radial') {
    this.canvas  = canvas;
    this.ctx     = canvas.getContext('2d');
    this.sceneId = sceneId;
    this.target  = { ..._def, colA:[..._def.colA], colB:[..._def.colB] };
    this.current = { ..._def, colA:[..._def.colA], colB:[..._def.colB] };
    this.elapsed = 0;
    this.bars    = new Array(96).fill(0);
    this.particles = [];
    this._initParticles();
    this._resize();
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
  }

  _initParticles() {
    this.particles = [];
    for (let i = 0; i < 140; i++) this.particles.push({
      x: Math.random(), y: Math.random(),
      vx:(Math.random()-0.5)*0.0005, vy:(Math.random()-0.5)*0.0005,
      size: Math.random()*2+1, seed: Math.random(),
    });
  }

  setScene(id) { this.sceneId = id; this.bars.fill(0); this._initParticles(); }

  setVibe(v) {
    this.target = { warm:v.visual.warm, speed:v.visual.speed, react:v.visual.react, dark:v.visual.dark,
                    colA:[...v.visual.colA], colB:[...v.visual.colB] };
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.canvas.width  = window.innerWidth  * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.dpr = dpr;
  }

  _col(rgb, a=1) { return `rgba(${Math.round(rgb[0]*255)},${Math.round(rgb[1]*255)},${Math.round(rgb[2]*255)},${a})`; }
  _warm(rgb) { return [Math.min(1,rgb[0]+this.current.warm*0.1), rgb[1], Math.max(0,rgb[2]-this.current.warm*0.05)]; }
  _lerp(a,b,t) { return a+(b-a)*t; }
  _blend(t) {
    const L=this._lerp, c=this.current;
    return this._warm([L(c.colA[0],c.colB[0],t),L(c.colA[1],c.colB[1],t),L(c.colA[2],c.colB[2],t)]);
  }

  render(tracker, dt, analyser) {
    this.elapsed += dt * this.current.speed;
    const k=0.04, L=this._lerp.bind(this), c=this.current, tg=this.target;
    c.warm  = L(c.warm,  tg.warm,  k); c.speed = L(c.speed, tg.speed, k);
    c.react = L(c.react, tg.react, k); c.dark  = L(c.dark,  tg.dark,  k);
    for (let i=0;i<3;i++) { c.colA[i]=L(c.colA[i],tg.colA[i],k); c.colB[i]=L(c.colB[i],tg.colB[i],k); }

    const ctx=this.ctx, W=this.canvas.width, H=this.canvas.height;
    ctx.fillStyle=`rgba(0,0,0,${0.12+c.dark*0.1})`; ctx.fillRect(0,0,W,H);

    if (!analyser) return;
    const fd=new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(fd);
    const nB=this.bars.length;
    for (let i=0;i<nB;i++) {
      const bs=Math.floor(Math.pow(i/nB,1.8)*300), be=Math.floor(Math.pow((i+1)/nB,1.8)*300);
      let v=0; for (let j=bs;j<=be&&j<fd.length;j++) v=Math.max(v,fd[j]);
      v/=255;
      v=v<0.08?v*0.25:Math.pow((v-0.08)/0.92,0.6);
      v*=c.react;
      this.bars[i]=v>this.bars[i]?v:this.bars[i]*0.88+v*0.12;
    }

    switch(this.sceneId){
      case 'radial':    this._radial(ctx,W,H,tracker,analyser); break;
      case 'linear':    this._linear(ctx,W,H,tracker); break;
      case 'particles': this._particles2d(ctx,W,H,tracker); break;
      case 'rings':     this._rings(ctx,W,H,tracker,analyser); break;
      case 'kaleido':   this._kaleido(ctx,W,H,tracker); break;
      default:          this._radial(ctx,W,H,tracker,analyser);
    }
  }

  _radial(ctx,W,H,tracker,analyser){
    const cx=W/2,cy=H/2,nB=this.bars.length;
    const baseR=Math.min(W,H)*0.14*(1+tracker.bass*0.5+tracker.beat*0.2);
    const maxR=Math.min(W,H)*0.45;
    ctx.save(); ctx.translate(cx,cy);
    for(let i=0;i<nB;i++){
      const angle=(i/nB)*Math.PI*2-Math.PI/2, len=this.bars[i]*maxR;
      ctx.strokeStyle=this._col(this._blend(i/nB),Math.min(1,0.3+this.bars[i]*0.9));
      ctx.lineWidth=(2+this.bars[i]*4)*this.dpr;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle)*baseR,Math.sin(angle)*baseR);
      ctx.lineTo(Math.cos(angle)*(baseR+len),Math.sin(angle)*(baseR+len));
      ctx.stroke();
    }
    ctx.restore();
    const rR=baseR*(0.9+tracker.bass*0.6+tracker.beat*0.3);
    const g=ctx.createRadialGradient(cx,cy,rR*0.3,cx,cy,rR);
    g.addColorStop(0,this._col(this.current.colA,0.1+tracker.beat*0.4));
    g.addColorStop(0.6,this._col(this.current.colB,0.15+tracker.bass*0.5));
    g.addColorStop(1,this._col(this.current.colB,0));
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,rR,0,Math.PI*2); ctx.fill();
    const td=new Uint8Array(analyser.fftSize); analyser.getByteTimeDomainData(td);
    ctx.strokeStyle=this._col(this.current.colA,0.7+tracker.high*0.3);
    ctx.lineWidth=(1.5+tracker.high*2)*this.dpr; ctx.beginPath();
    const step=Math.max(1,Math.floor(td.length/200));
    for(let i=0;i<td.length;i+=step){
      const v=(td[i]-128)/128, angle=(i/td.length)*Math.PI*2;
      const r=baseR*0.65+v*baseR*0.5*this.current.react;
      const x=cx+Math.cos(angle)*r,y=cy+Math.sin(angle)*r;
      i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.closePath(); ctx.stroke();
  }

  _linear(ctx,W,H,tracker){
    const nB=this.bars.length,bW=W/nB,maxH=H*0.6,cy=H/2;
    for(let i=0;i<nB;i++){
      const h=this.bars[i]*maxH, intensity=0.4+this.bars[i]*0.7;
      const g=ctx.createLinearGradient(0,cy-h,0,cy+h);
      const c=this._blend(i/nB);
      g.addColorStop(0,this._col(c,0.1*intensity));
      g.addColorStop(0.5,this._col(c,Math.min(1,intensity)));
      g.addColorStop(1,this._col(c,0.1*intensity));
      ctx.fillStyle=g; ctx.fillRect(i*bW+bW*0.1,cy-h,bW*0.8,h*2);
    }
    ctx.strokeStyle=this._col(this.current.colA,0.15+tracker.beat*0.8+tracker.bass*0.3);
    ctx.lineWidth=(0.5+tracker.beat*6+tracker.bass*3)*this.dpr;
    ctx.beginPath(); ctx.moveTo(0,cy); ctx.lineTo(W,cy); ctx.stroke();
    if(tracker.beat>0.2){
      const gw=ctx.createLinearGradient(0,cy-H*0.1*tracker.beat,0,cy+H*0.1*tracker.beat);
      gw.addColorStop(0,this._col(this.current.colB,0));
      gw.addColorStop(0.5,this._col(this.current.colB,0.25*tracker.beat));
      gw.addColorStop(1,this._col(this.current.colB,0));
      ctx.fillStyle=gw; ctx.fillRect(0,cy-H*0.1*tracker.beat,W,H*0.2*tracker.beat);
    }
  }

  _particles2d(ctx,W,H,tracker){
    const push=tracker.bass*0.006*this.current.react+tracker.beat*0.02;
    for(const p of this.particles){
      const dx=p.x-0.5,dy=p.y-0.5,dist=Math.sqrt(dx*dx+dy*dy)+0.0001;
      p.vx+=(dx/dist)*push*0.4; p.vy+=(dy/dist)*push*0.4;
      p.vx*=0.94; p.vy*=0.94;
      p.x+=p.vx*this.current.speed; p.y+=p.vy*this.current.speed;
      if(p.x<-0.05)p.x=1.05;else if(p.x>1.05)p.x=-0.05;
      if(p.y<-0.05)p.y=1.05;else if(p.y>1.05)p.y=-0.05;
    }
    const connR=0.1+tracker.high*0.08;
    ctx.lineWidth=(0.5+tracker.high*2)*this.dpr;
    for(let i=0;i<this.particles.length;i++){
      const a=this.particles[i];
      for(let j=i+1;j<this.particles.length;j++){
        const b=this.particles[j],dx=a.x-b.x,dy=a.y-b.y,dd=Math.sqrt(dx*dx+dy*dy);
        if(dd<connR){
          ctx.strokeStyle=this._col(this._blend(a.seed),(1-dd/connR)*(0.15+tracker.high*0.6+tracker.beat*0.3));
          ctx.beginPath(); ctx.moveTo(a.x*W,a.y*H); ctx.lineTo(b.x*W,b.y*H); ctx.stroke();
        }
      }
    }
    for(const p of this.particles){
      const c=this._blend(p.seed), size=p.size*this.dpr*(0.6+tracker.bass*2.5+tracker.beat*1.5);
      if(tracker.beat>0.3){ctx.fillStyle=this._col(c,0.15*tracker.beat);ctx.beginPath();ctx.arc(p.x*W,p.y*H,size*3,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle=this._col(c,0.7+tracker.bass*0.3);
      ctx.beginPath();ctx.arc(p.x*W,p.y*H,size,0,Math.PI*2);ctx.fill();
    }
  }

  _rings(ctx,W,H,tracker,analyser){
    const cx=W/2,cy=H/2,td=new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(td);
    const nR=5,maxR=Math.min(W,H)*0.42;
    for(let r=0;r<nR;r++){
      const baseR=maxR*(0.18+r*0.16)*(1+tracker.bass*0.25);
      const activity=0.3+tracker.bass*0.4+tracker.mid*0.3+tracker.beat*0.4;
      ctx.strokeStyle=this._col(this._blend(r/nR),Math.min(1,activity));
      ctx.lineWidth=(1.5+tracker.beat*5+tracker.bass*2)*this.dpr;
      ctx.beginPath();
      const step=Math.max(1,Math.floor(td.length/180));
      const off=(r*td.length/nR)|0;
      for(let i=0;i<td.length;i+=step){
        const v=(td[(i+off)%td.length]-128)/128;
        const angle=(i/td.length)*Math.PI*2+this.elapsed*0.1*(r+1);
        const rr=baseR+v*120*this.dpr*this.current.react*(1+r*0.2)*(1+tracker.bass*0.8);
        const x=cx+Math.cos(angle)*rr,y=cy+Math.sin(angle)*rr;
        i===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }
      ctx.closePath(); ctx.stroke();
    }
  }

  _kaleido(ctx,W,H,tracker){
    const cx=W/2,cy=H/2,segs=8,nB=32,maxR=Math.min(W,H)*0.55;
    ctx.save(); ctx.translate(cx,cy);
    ctx.rotate(this.elapsed*(0.15+tracker.bass*0.3));
    for(let s=0;s<segs;s++){
      ctx.save(); ctx.rotate((Math.PI*2/segs)*s);
      if(s%2===1)ctx.scale(1,-1);
      for(let i=0;i<nB;i++){
        const bI=Math.floor(i*this.bars.length/nB),v=this.bars[bI];
        const angle=(i/nB)*(Math.PI*2/segs),len=v*maxR;
        ctx.strokeStyle=this._col(this._blend(i/nB),0.3+v*0.7);
        ctx.lineWidth=(1.5+v*5)*this.dpr;
        const r1=Math.min(W,H)*0.03;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle)*r1,Math.sin(angle)*r1);
        ctx.lineTo(Math.cos(angle)*(r1+len),Math.sin(angle)*(r1+len));
        ctx.stroke();
      }
      ctx.restore();
    }
    const pR=Math.min(W,H)*0.03*(0.4+tracker.bass*2.0+tracker.beat*1.5);
    const g=ctx.createRadialGradient(0,0,0,0,0,pR*3);
    g.addColorStop(0,this._col(this.current.colA,0.3+tracker.beat*0.6));
    g.addColorStop(0.5,this._col(this.current.colB,0.2+tracker.bass*0.3));
    g.addColorStop(1,this._col(this.current.colB,0));
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(0,0,pR*3,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }

  destroy() { window.removeEventListener('resize', this._onResize); }
}
