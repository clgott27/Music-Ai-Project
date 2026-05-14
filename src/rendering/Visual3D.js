import { VIBES } from '../data/vibes.js';

const VERT = `attribute vec2 pos; void main() { gl_Position = vec4(pos, 0, 1); }`;

const FRAG_WAVES = `
precision highp float;
uniform float u_time,u_bass,u_mid,u_high,u_beat,u_warm,u_speed,u_react,u_dark;
uniform vec3 u_colA,u_colB; uniform vec2 u_res;
float surface(vec2 p){
  float t=u_time*u_speed;
  float h=sin(p.x*0.5+t)*cos(p.y*0.4-t*0.8)*0.5;
  h+=sin(p.x*1.2-t*1.5)*cos(p.y*1.0+t)*0.25;
  h+=sin(p.x*2.0+t*2.0)*sin(p.y*1.8+t)*u_mid*u_react*1.0;
  h+=u_bass*u_react*1.8*sin(length(p)*0.6-t*2.0);
  h+=u_beat*sin(length(p)*1.5-t*4.0)*0.6;
  return h;
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.0-u_res)/min(u_res.x,u_res.y);
  float energy=u_bass*0.6+u_mid*0.3+u_high*0.2;
  float brightness=0.08+energy*u_react*1.8;
  vec3 ro=vec3(0.0,3.0+u_bass*u_react*1.5,-u_time*u_speed*2.0);
  vec3 rd=normalize(vec3(uv.x,uv.y-(0.6-u_bass*u_react*0.15),1.0));
  vec3 col=vec3(0.0);
  if(rd.y<-0.01){
    float t=-ro.y/rd.y;
    if(t>0.0&&t<50.0){
      vec2 hitP=vec2(ro.x+rd.x*t,ro.z+rd.z*t);
      float h=surface(hitP);
      float tAdj=(h-ro.y)/rd.y;
      if(tAdj>0.0)t=tAdj;
      vec2 p=vec2(ro.x+rd.x*t,ro.z+rd.z*t);
      h=surface(p);
      float eps=0.1;
      float hx=surface(p+vec2(eps,0.0))-h,hz=surface(p+vec2(0.0,eps))-h;
      vec3 n=normalize(vec3(-hx,eps,-hz));
      vec2 g=abs(fract(p*0.5)-0.5);
      float grid=smoothstep(0.48,0.5,max(g.x,g.y));
      vec3 waveCol=mix(u_colA,u_colB,clamp(h*0.4+0.5,0.0,1.0));
      waveCol+=mix(u_colA,u_colB,0.8)*smoothstep(-0.2,1.2,h)*0.8;
      vec3 gridCol=mix(u_colA,u_colB,0.7)*grid;
      float rim=pow(1.0-max(0.0,n.y),3.0);
      waveCol+=mix(u_colA,u_colB,0.5)*rim*(0.4+u_high*u_react*0.8);
      float fog=exp(-t*0.06);
      col=(waveCol*0.5+gridCol*1.2)*fog;
      col+=gridCol*u_beat*1.2;
      col+=mix(u_colA,u_colB,0.6)*u_bass*u_react*0.3*fog;
    }
  }
  if(rd.y>-0.01||col==vec3(0.0))col+=mix(u_colA,u_colB,0.3)*smoothstep(-0.2,0.6,rd.y)*0.15*brightness;
  col+=mix(u_colA,u_colB,0.5)*(1.0-smoothstep(0.0,0.3,abs(rd.y+0.15)))*(0.15+energy*0.9);
  col*=brightness; col.r+=u_warm*0.08; col.b-=u_warm*0.05;
  col*=smoothstep(1.8,0.3,length(uv))*(1.0-u_dark*0.35);
  col=col/(1.0+col); col=pow(col,vec3(0.85+u_dark*0.15));
  gl_FragColor=vec4(col,1.0);
}`;

const FRAG_PRISM = `
precision highp float;
uniform float u_time,u_bass,u_mid,u_high,u_beat,u_warm,u_speed,u_react,u_dark;
uniform vec3 u_colA,u_colB; uniform vec2 u_res;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float octa(vec3 p,float s){p=abs(p);return(p.x+p.y+p.z-s)*0.57735027;}
float map(vec3 p){
  p.z+=u_time*0.8*u_speed; p.xy*=rot(p.z*0.08+u_time*0.05*u_speed);
  vec3 q=mod(p,10.0)-5.0;
  for(int i=0;i<4;i++){q=abs(q)-1.4;q.xz*=rot(u_time*0.2*u_speed+u_bass*u_react*0.4);q*=1.25;}
  return octa(q,1.0+u_bass*u_react*2.0+u_beat*0.8)*0.1;
}
vec3 pal(float t){return mix(u_colA,u_colB,0.5+0.5*sin(t*6.28+u_time*0.2));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.0-u_res)/min(u_res.x,u_res.y);
  float energy=u_bass*0.6+u_mid*0.3+u_high*0.2;
  vec3 ro=vec3(0,0,-7),rd=normalize(vec3(uv,1.3-u_bass*u_react*0.3));
  float t=0.0,glow=0.0;
  for(int i=0;i<80;i++){vec3 p=ro+rd*t;float d=map(p);glow+=exp(-d*6.0)*0.012;if(abs(d)<0.003||t>40.0)break;t+=d*0.8;}
  vec3 col=t<40.0?pal(t*0.04)*exp(-t*(0.13+u_dark*0.2)):vec3(0);
  col+=mix(u_colA,u_colB,0.5)*glow*(0.3+energy*1.6)+vec3(u_high*u_react*0.25)+mix(u_colA,vec3(1),0.3)*u_beat*0.6;
  col.r+=u_warm*0.08;col.b-=u_warm*0.06;
  col*=(0.1+energy*u_react*1.7)*smoothstep(1.7,0.2,length(uv))*(1.0-u_dark*0.3);
  col=col/(1.0+col);col=pow(col,vec3(0.85+u_dark*0.15));gl_FragColor=vec4(col,1.0);
}`;

const FRAG_CUBES = `
precision highp float;
uniform float u_time,u_bass,u_mid,u_high,u_beat,u_warm,u_speed,u_react,u_dark;
uniform vec3 u_colA,u_colB; uniform vec2 u_res;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float cube(vec3 p,vec3 s){vec3 q=abs(p)-s;return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0);}
float map(vec3 p){
  p.xz*=rot(u_time*0.2*u_speed);p.yz*=rot(u_time*0.15*u_speed);
  vec3 q=mod(p,7.0)-3.5,id=floor(p/7.0);
  float seed=fract(sin(dot(id,vec3(12.1,78.3,45.7)))*43758.5);
  q.xy*=rot(u_time*0.4*u_speed+seed*6.28+u_beat*0.5);
  q.yz*=rot(u_time*0.3*u_speed+length(id)*0.1);
  return cube(q,vec3(0.3+u_bass*u_react*1.3+seed*0.2));
}
vec3 pal(float t){return mix(u_colA,u_colB,0.5+0.5*sin(t*2.5+u_time*0.3));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.0-u_res)/min(u_res.x,u_res.y);
  float energy=u_bass*0.6+u_mid*0.3+u_high*0.2;
  vec3 ro=vec3(0,0,-10),rd=normalize(vec3(uv,1.2-u_bass*u_react*0.25));
  float t=0.0,glow=0.0;
  for(int i=0;i<70;i++){vec3 p=ro+rd*t;float d=map(p);glow+=exp(-d*5.0)*0.01;if(abs(d)<0.002||t>40.0)break;t+=d*0.8;}
  vec3 col=t<40.0?pal(t*0.05)*exp(-t*(0.12+u_dark*0.2)):vec3(0);
  col+=mix(u_colA,u_colB,0.6)*glow*(0.3+energy*1.5)+mix(u_colA,vec3(1),0.3)*u_beat*0.7+vec3(u_high*u_react*0.15);
  col.r+=u_warm*0.08;col.b-=u_warm*0.06;
  col*=(0.1+energy*u_react*1.8)*smoothstep(1.7,0.3,length(uv))*(1.0-u_dark*0.3);
  col=col/(1.0+col);col=pow(col,vec3(0.85+u_dark*0.15));gl_FragColor=vec4(col,1.0);
}`;

const FRAG_LATTICE = `
precision highp float;
uniform float u_time,u_bass,u_mid,u_high,u_beat,u_warm,u_speed,u_react,u_dark;
uniform vec3 u_colA,u_colB; uniform vec2 u_res;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
float map(vec3 p){
  p.z+=u_time*0.6*u_speed;p.xy*=rot(sin(u_time*0.1*u_speed)*0.5+u_bass*u_react*0.3);
  vec3 q=abs(mod(p,4.0)-2.0);
  for(int i=0;i<3;i++){q=abs(q)-0.5;q.xy*=rot(u_time*0.25*u_speed);q*=1.5+u_bass*u_react*0.4;}
  return min(length(q.xz),length(q.yz))-(0.08+u_mid*u_react*1.0);
}
vec3 pal(float t){return mix(u_colA,u_colB,0.5+0.5*sin(t*4.0+u_time*0.25));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.0-u_res)/min(u_res.x,u_res.y);
  float energy=u_bass*0.5+u_mid*0.35+u_high*0.15;
  vec3 ro=vec3(0,0,-5),rd=normalize(vec3(uv,1.5));
  float t=0.0,glow=0.0;
  for(int i=0;i<80;i++){vec3 p=ro+rd*t;float d=map(p);glow+=exp(-d*10.0)*0.015;if(abs(d)<0.002||t>30.0)break;t+=d*0.9;}
  vec3 col=t<30.0?pal(t*0.08)*exp(-t*(0.18+u_dark*0.2)):vec3(0);
  col+=mix(u_colA,u_colB,0.7)*glow*(0.4+energy*1.7)+vec3(u_high*u_react*0.35)+mix(u_colA,vec3(1),0.2)*u_beat*0.5;
  col.r+=u_warm*0.08;col.b-=u_warm*0.06;
  col*=(0.08+energy*u_react*2.0)*smoothstep(1.6,0.3,length(uv))*(1.0-u_dark*0.3);
  col=col/(1.0+col);col=pow(col,vec3(0.85+u_dark*0.15));gl_FragColor=vec4(col,1.0);
}`;

const FRAG_PLASMA = `
precision highp float;
uniform float u_time,u_bass,u_mid,u_high,u_beat,u_warm,u_speed,u_react,u_dark;
uniform vec3 u_colA,u_colB; uniform vec2 u_res;
float hash(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float map(vec3 p){
  float n=noise(p*1.5+u_time*0.3*u_speed)*0.5+noise(p*3.0+u_time*0.5*u_speed)*0.25;
  return length(p)-(1.0+u_bass*u_react*1.8+u_beat*0.5+n*(0.4+u_mid*u_react*1.2));
}
vec3 pal(float t){return mix(u_colA,u_colB,0.5+0.5*sin(t*3.14+u_time*0.2));}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.0-u_res)/min(u_res.x,u_res.y);
  float energy=u_bass*0.6+u_mid*0.3+u_high*0.2;
  vec3 ro=vec3(0,0,-4),rd=normalize(vec3(uv,1.4));
  float t=0.0,glow=0.0;
  for(int i=0;i<60;i++){vec3 p=ro+rd*t;float d=map(p);glow+=exp(-abs(d)*3.0)*0.012;if(abs(d)<0.003||t>8.0)break;t+=d*0.6;}
  vec3 col=vec3(0);
  if(t<8.0){
    vec3 p=ro+rd*t;
    float eps=0.01;
    vec3 n=normalize(vec3(map(p+vec3(eps,0,0))-map(p-vec3(eps,0,0)),map(p+vec3(0,eps,0))-map(p-vec3(0,eps,0)),map(p+vec3(0,0,eps))-map(p-vec3(0,0,eps))));
    float fresnel=pow(1.0-max(0.0,dot(-rd,n)),2.0);
    col=pal(length(p)*0.5+u_bass*0.5)*(0.2+fresnel*(1.2+u_high*u_react*0.8))*exp(-t*(0.08+u_dark*0.15));
  }
  col+=mix(u_colA,u_colB,0.8)*glow*(0.6+energy*1.8)+mix(u_colA,vec3(1),0.3)*u_beat*0.8;
  col.r+=u_warm*0.08;col.b-=u_warm*0.06;
  col*=(0.12+energy*u_react*1.8)*smoothstep(1.7,0.2,length(uv))*(1.0-u_dark*0.3);
  col=col/(1.0+col);col=pow(col,vec3(0.85+u_dark*0.15));gl_FragColor=vec4(col,1.0);
}`;

const FRAGS = { waves: FRAG_WAVES, prism: FRAG_PRISM, cubes: FRAG_CUBES, lattice: FRAG_LATTICE, plasma: FRAG_PLASMA };

const _def = VIBES.neutral.visual;

export class Visual3D {
  constructor(canvas, sceneId = 'waves') {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    this.elapsed = 0;
    this.target  = { ..._def, colA: [..._def.colA], colB: [..._def.colB] };
    this.current = { ..._def, colA: [..._def.colA], colB: [..._def.colB] };
    this.prog = null; this.vbo = null;
    this._compile(sceneId);
    this._resize();
    this._onResize = () => this._resize();
    window.addEventListener('resize', this._onResize);
  }

  _compile(sceneId) {
    const gl = this.gl;
    if (this.prog) gl.deleteProgram(this.prog);
    const prog = gl.createProgram();
    const mkShader = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    };
    mkShader(gl.VERTEX_SHADER, VERT);
    mkShader(gl.FRAGMENT_SHADER, FRAGS[sceneId] || FRAGS.waves);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    this.prog = prog;

    if (!this.vbo) {
      this.vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    } else { gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo); }

    const posLoc = gl.getAttribLocation(prog, 'pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const u = n => gl.getUniformLocation(prog, n);
    this.uni = { t:u('u_time'),r:u('u_res'),b:u('u_bass'),m:u('u_mid'),h:u('u_high'),bt:u('u_beat'),
                 warm:u('u_warm'),speed:u('u_speed'),react:u('u_react'),dark:u('u_dark'),
                 colA:u('u_colA'),colB:u('u_colB') };
  }

  setScene(id) { this._compile(id); }

  setVibe(v) {
    this.target = { warm:v.visual.warm, speed:v.visual.speed, react:v.visual.react, dark:v.visual.dark,
                    colA:[...v.visual.colA], colB:[...v.visual.colB] };
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.canvas.width  = window.innerWidth  * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(tracker, dt) {
    this.elapsed += dt * this.current.speed;
    const k = 0.04, L = (a,b,t) => a+(b-a)*t;
    this.current.warm  = L(this.current.warm,  this.target.warm,  k);
    this.current.speed = L(this.current.speed, this.target.speed, k);
    this.current.react = L(this.current.react, this.target.react, k);
    this.current.dark  = L(this.current.dark,  this.target.dark,  k);
    for (let i = 0; i < 3; i++) {
      this.current.colA[i] = L(this.current.colA[i], this.target.colA[i], k);
      this.current.colB[i] = L(this.current.colB[i], this.target.colB[i], k);
    }
    const gl = this.gl, u = this.uni, c = this.current;
    gl.uniform1f(u.t,     this.elapsed);
    gl.uniform2f(u.r,     this.canvas.width, this.canvas.height);
    gl.uniform1f(u.b,     tracker.bass);
    gl.uniform1f(u.m,     tracker.mid);
    gl.uniform1f(u.h,     tracker.high);
    gl.uniform1f(u.bt,    tracker.beat);
    gl.uniform1f(u.warm,  c.warm);
    gl.uniform1f(u.speed, c.speed);
    gl.uniform1f(u.react, c.react);
    gl.uniform1f(u.dark,  c.dark);
    gl.uniform3fv(u.colA, c.colA);
    gl.uniform3fv(u.colB, c.colB);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy() { window.removeEventListener('resize', this._onResize); }
}
