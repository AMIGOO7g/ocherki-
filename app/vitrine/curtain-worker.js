// v381 — the curtains are drawn here, away from the page: while the new screen is laid out behind them (the page busy for a
// second or two), their movement goes on frame by frame without waiting for it — the swing as they meet stays whole.
// The same drawing as before (v368–v380); the page only tells it what to draw. Runs in a worker, or on the page if the browser
// cannot hand a canvas to a worker.
(function(self){
  let g=null,cv=null,pr=null,U={},pts=null,TX={},ready=false;
  let W=0,Hh=0,st={t0c:-100,t0o:-100,wF:250,wT:250},anim=false,hold=false,green=false,L=[-9999,-9999,-9999,-9999],lr=200,raf=0,off=0;
  const SO=1.78;
  const now=()=>(performance.now()+off)/1000;
  const vs=`attribute vec2 a;uniform float side,t0c,t0o,tt,wF,wT,wC,bel,sc,so,zk;uniform vec2 res;varying vec2 uv;varying vec2 pd;varying vec2 sp;
float spring(float x,float z){if(x<=0.)return 0.;float w=7.2;float s=sqrt(1.-z*z);return 1.-exp(-z*w*x)*(cos(w*s*x)+z/s*sin(w*s*x));}
void main(){float u=a.x,y=a.y;float lag=0.24*pow(y,1.2);float z=mix(0.72,0.62,y);
 float c=spring(((tt-t0c)*sc-lag)/0.95,mix(z,mix(0.95,0.9,y),zk));float o=spring(((tt-t0o)*so-lag)/1.05,z);
 float w=wF+(wC-wF)*c-(wC-wT)*o;w=clamp(w,min(wF,wT)-(wC-min(wF,wT))*0.06,wC+(wC-min(wF,wT))*0.06);
 float mv=abs(c*(1.-c))*4.*(1.-step(1.,c))+abs(o*(1.-o))*4.*step(0.001,o)*(1.-step(1.,o));
 float x=u*w+u*u*sin(y*3.14159)*bel*mv;float X=side<0.?x:res.x-x;
 uv=vec2(u,y);pd=vec2(u*w,w);sp=vec2(X,y*res.y);
 gl_Position=vec4(X/res.x*2.-1.,1.-y*2.,0.,1.);}`;
  const fs=`precision highp float;uniform sampler2D tex;uniform float side,natW,uI,green,texW,ga,nt,dm;uniform vec2 res;uniform vec4 lp;uniform float lr;varying vec2 uv;varying vec2 pd;varying vec2 sp;
vec3 cloth(float u,float v){float a=6./texW,bw=60./texW,P=1.-2.*a-bw;float q=mod(u-a,P);
 vec3 c=texture2D(tex,vec2(a+q,v)).rgb;if(q<bw){float k=q/bw;k=k*k*(3.-2.*k);c=mix(texture2D(tex,vec2(a+q+P,v)).rgb,c,k);}return c;}
void main(){float u=uI-(pd.y-pd.x)/natW;float v=uv.y;if(side>0.&&nt<.5){v=1.-v;}/* v411: the dark-hall cloth stands upright on both sides (its light is on the upper folds) */
 vec3 c=cloth(u,v);
 if(nt>.5){gl_FragColor=vec4(c*.5*ga,ga);return;}/* v411: the green dark-hall cloth evenly toned down (only a little light from the screen on it); v413: the one cloth of the dark hall, in the day theme too */
 if(green>.5){vec2 qa=(sp-lp.xy)/vec2(lr,lr*1.25),qb=(sp-lp.zw)/vec2(lr,lr*1.25);float g=max(max(0.,1.-length(qa)),max(0.,1.-length(qb)));g=g*g*(3.-2.*g)*.42;
  c=mix(c,1.-(1.-c)*(1.-vec3(150.,210.,170.)/255.),g);c*=1.-.34*max(0.,(uv.y-.4)/.6);}
 if(green<.5){c=1.-(1.-c)*.78;}
 gl_FragColor=vec4(c*dm*ga,ga);}`;/* v413: dm — the day cloth goes into shadow as the hall darkens */
  function setup(canvas){cv=canvas;g=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true});if(!g)throw new Error('no webgl');
    const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o;};
    pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,vs));g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw new Error('link');g.useProgram(pr);
    const NX=80,NY=60,p=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)[[i,j],[i+1,j],[i,j+1],[i+1,j],[i+1,j+1],[i,j+1]].forEach(([x,y])=>p.push(x/NX,y/NY));pts=p;
    const bf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,bf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(pts),g.STATIC_DRAW);
    const al=g.getAttribLocation(pr,'a');g.enableVertexAttribArray(al);g.vertexAttribPointer(al,2,g.FLOAT,false,0,0);
    ['side','t0c','t0o','tt','wF','wT','wC','bel','sc','so','zk','res','natW','uI','green','texW','lp','lr','ga','nt','dm'].forEach(n=>U[n]=g.getUniformLocation(pr,n));}
  async function load(k,url){const b=await (await fetch(url)).blob();const im=await createImageBitmap(b);const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]].forEach(([p,v])=>g.texParameteri(g.TEXTURE_2D,p,v));
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);TX[k]={t,w:im.width,h:im.height};try{im.close();}catch(_){}}
  /* day ↔ evening the cloth changes over .8 s: the old cloth is drawn, the new one over it, fading in */
  let gFrom=null,gTo=0,gT0=0;
  const gNow=()=>{if(gFrom===gTo)return gTo;const k=Math.min(1,(performance.now()-gT0)/800);const e=.5-.5*Math.cos(Math.PI*k);if(k>=1)gFrom=gTo;return gFrom+(gTo-gFrom)*e;};
  const gMix=()=>{const to=green?1:0;if(gFrom===null){gFrom=gTo=to;}if(to!==gTo){gFrom=gNow();gTo=to;gT0=performance.now();}return gNow();};
  /* v411: the cinema — the dark-hall cloth (lit only by the screen, the light on the folds facing it) comes over the room's cloth as the light goes down */
  let cFrom=0,cTo=0,cT0=0,cMs=3500;
  const cNow=()=>{if(cFrom===cTo)return cTo;const k=Math.min(1,(performance.now()-cT0)/cMs);const e=.5-.5*Math.cos(Math.PI*k);if(k>=1)cFrom=cTo;return cFrom+(cTo-cFrom)*e;};
  const WC=s=>W/2+W*(s<0?44:6)/1600;
  function draw(t){if(!ready||!W)return;g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
    g.uniform2f(U.res,W,Hh);g.uniform1f(U.tt,t);g.uniform1f(U.t0c,st.t0c);g.uniform1f(U.t0o,st.t0o);
    g.uniform1f(U.wF,st.wF);g.uniform1f(U.wT,st.wT);g.uniform1f(U.sc,st.sc||1);g.uniform1f(U.zk,st.zk||0);g.uniform1f(U.so,SO);g.uniform1f(U.bel,st.bel!=null?st.bel:W*10/1600);
    const gm=gMix();g.uniform4f(U.lp,L[0],L[1],L[2],L[3]);g.uniform1f(U.lr,lr);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    const cm=TX.nt?cNow():0;
    const pass=(T,gr,a,n)=>{const nat=T.w/T.h*Hh;g.uniform1f(U.natW,nat);g.uniform1f(U.uI,n?.985:250/nat);g.uniform1f(U.nt,n||0);g.uniform1f(U.dm,n?1:1-.82*cm);g.uniform1f(U.green,gr);g.uniform1f(U.texW,T.w);g.uniform1f(U.ga,a);g.bindTexture(g.TEXTURE_2D,T.t);g.drawArrays(g.TRIANGLES,0,pts.length/2);};
    [-1,1].forEach(s=>{g.uniform1f(U.side,s);g.uniform1f(U.wC,st.wc!=null?st.wc:WC(s));if(cm<1){if(gm<1)pass(TX.iv,0,1);if(gm>0)pass(TX.gn,1,gm<1?gm:1);}/* v413: the hall goes dark first, the green cloth comes up in the dark (the two folds crossing showed through each other) */if(cm>0){let e=Math.max(0,Math.min(1,(cm-.35)/.65));e=e*e*(3-2*e);if(e>0)pass(TX.nt,0,e,1);}});}
  const RAF=self.requestAnimationFrame?f=>self.requestAnimationFrame(f):f=>setTimeout(f,16);
  function loop(){raf=0;const fading=gFrom!==gTo||cFrom!==cTo;if(anim&&!hold)draw(now());else if(fading)draw(now());/* v411: drawn as they stand now (shut and still for the cinema, or open at rest) */if((anim&&!hold)||fading)raf=RAF(loop);}
  const kick=()=>{if(!raf)raf=RAF(loop);};
  self.onmessage=async e=>{const m=e.data||{};if(m.ping){self.postMessage({pong:1});return;}
    if(m.init){try{off=(m.origin!=null&&performance.timeOrigin!=null)?performance.timeOrigin-m.origin:0;setup(m.canvas);await Promise.all([load('iv',m.base+'curtain-ivory.webp'),load('gn',m.base+'curtain-green.webp')]);ready=true;/* v411: the dark-hall cloth comes after, unhurried (only the cinema needs it) */load('nt',m.base+'curtain-night.webp').catch(()=>{});self.postMessage({ready:true});}
      catch(err){self.postMessage({fail:String(err&&err.message||err)});}return;}
    if(m.size){W=m.size.W;Hh=m.size.H;if(cv.width!==m.size.bw||cv.height!==m.size.bh){cv.width=m.size.bw;cv.height=m.size.bh;}}
    if(m.lamps){L=m.lamps.L;lr=m.lamps.lr;}
    if('green' in m)green=!!m.green;
    if('cine' in m){const to=m.cine?1:0;if(to!==cTo){cFrom=cNow();cTo=to;cT0=performance.now();cMs=m.cineMs||3500;}}
    if(m.st)st=m.st;
    if('anim' in m)anim=!!m.anim;
    if('hold' in m)hold=!!m.hold;
    /* a still picture (at rest, or the last frame before it holds) */
    if(m.draw!=null)draw(m.draw==='now'?now():m.draw);
    kick();};
})(self);
