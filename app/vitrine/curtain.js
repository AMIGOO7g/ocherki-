// v368 — the curtains. They hang where the still curtains hung (the same width on each screen) and between the screens they
// close: the top runs first, the hem follows and swings a little; the fabric travels with its folds. The new screen is laid out
// behind them, and they open only once it stands ready. The lamps, the keys, the medallion and the clock stay in front of them;
// top and hem go on under the mat. Drawn by the graphics card: at rest the picture is drawn once and stands.
(()=>{const H=document.documentElement;if(window.OC_DRAPE)return;
  const cv=document.createElement('canvas');cv.className='vt-drape';cv.setAttribute('aria-hidden','true');
  let g=null;try{g=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true});}catch(_){}
  if(!g)return;
  const oRAF=window.requestAnimationFrame.bind(window),oST=window.setTimeout.bind(window);
  /* v369: at rest the curtains are the still curtains as they were (the same picture at its own size, the same folds); between
     the screens the cloth is held at its leading edge and comes out from behind the side as it closes, so the folds keep their size */
  const vs=`attribute vec2 a;uniform float side,t0c,t0o,tt,wF,wT,wC,bel,sc,so,zk;uniform vec2 res;varying vec2 uv;varying vec2 pd;varying vec2 sp;
float spring(float x,float z){if(x<=0.)return 0.;float w=7.2;float s=sqrt(1.-z*z);return 1.-exp(-z*w*x)*(cos(w*s*x)+z/s*sin(w*s*x));}
void main(){float u=a.x,y=a.y;float lag=0.24*pow(y,1.2);float z=mix(0.72,0.62,y);
 float c=spring(((tt-t0c)*sc-lag)/0.95,mix(z,mix(0.95,0.9,y),zk));float o=spring(((tt-t0o)*so-lag)/1.05,z);
 float w=wF+(wC-wF)*c-(wC-wT)*o;w=clamp(w,min(wF,wT)-(wC-min(wF,wT))*0.06,wC+(wC-min(wF,wT))*0.06);
 float mv=abs(c*(1.-c))*4.*(1.-step(1.,c))+abs(o*(1.-o))*4.*step(0.001,o)*(1.-step(1.,o));
 float x=u*w+u*u*sin(y*3.14159)*bel*mv;float X=side<0.?x:res.x-x;
 uv=vec2(u,y);pd=vec2(u*w,w);sp=vec2(X,y*res.y);
 gl_Position=vec4(X/res.x*2.-1.,1.-y*2.,0.,1.);}`;
  const fs=`precision highp float;uniform sampler2D tex;uniform float side,natW,uI,green,texW,ga;uniform vec2 res;uniform vec4 lp;uniform float lr;varying vec2 uv;varying vec2 pd;varying vec2 sp;
/* v372: where the closed cloth runs past the picture, the picture repeats without the knife-cut seam: 6 px of each edge are left out
   (the generated pictures carry a light rim there) and the end of one repeat melts into the start of the next over 60 px */
vec3 cloth(float u,float v){float a=6./texW,bw=60./texW,P=1.-2.*a-bw;float q=mod(u-a,P);
 vec3 c=texture2D(tex,vec2(a+q,v)).rgb;if(q<bw){float k=q/bw;k=k*k*(3.-2.*k);c=mix(texture2D(tex,vec2(a+q+P,v)).rgb,c,k);}return c;}
void main(){float u=uI-(pd.y-pd.x)/natW;float v=uv.y;if(side>0.){v=1.-v;}
 vec3 c=cloth(u,v);
 if(green>.5){vec2 qa=(sp-lp.xy)/vec2(lr,lr*1.25),qb=(sp-lp.zw)/vec2(lr,lr*1.25);float g=max(max(0.,1.-length(qa)),max(0.,1.-length(qb)));g=g*g*(3.-2.*g)*.42;
  c=mix(c,1.-(1.-c)*(1.-vec3(150.,210.,170.)/255.),g);c*=1.-.34*max(0.,(uv.y-.4)/.6);}
 if(green<.5){c=1.-(1.-c)*.78;}/* v373: the light curtains lighter */
 gl_FragColor=vec4(c*ga,ga);}`;
  const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o));return o;};
  let pr;try{pr=g.createProgram();g.attachShader(pr,sh(g.VERTEX_SHADER,vs));g.attachShader(pr,sh(g.FRAGMENT_SHADER,fs));g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))throw new Error('link');g.useProgram(pr);}catch(e){console.warn('drape',e);return;}
  const NX=80,NY=60,pts=[];for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)[[i,j],[i+1,j],[i,j+1],[i+1,j],[i+1,j+1],[i,j+1]].forEach(([p,q])=>pts.push(p/NX,q/NY));
  const bf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,bf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(pts),g.STATIC_DRAW);
  const al=g.getAttribLocation(pr,'a');g.enableVertexAttribArray(al);g.vertexAttribPointer(al,2,g.FLOAT,false,0,0);
  const U={};['side','t0c','t0o','tt','wF','wT','wC','bel','sc','so','zk','res','natW','uI','green','texW','lp','lr','ga'].forEach(n=>U[n]=g.getUniformLocation(pr,n));
  /* v379: between the screens the cloth moves faster — shut in 0.4 s, the opening settled in 1 s (it was 1.5 s and 1.8 s) */const SC=1.8,SO=1.78;/* v380: closing, the cloth comes to rest as it meets — no swing back (work begins behind it at that moment, and the swing stuttered) */const ZC=y=>.95+(.9-.95)*y;
  // the width each screen keeps the curtains at (the still curtains' widths)
  const REST={write:250,book:250,manuscript:160};
  const mode=()=>H.dataset.vtm in REST?H.dataset.vtm:'write';
  const base=new URL('../../assets/vitrine/',document.currentScript?.src||location.href).href;
  const TX={};let ready=false;
  const load=(k,f)=>new Promise(r=>{const im=new Image();im.decoding='async';im.onload=()=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    [[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]].forEach(([p,v])=>g.texParameteri(g.TEXTURE_2D,p,v));
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);TX[k]={t,w:im.naturalWidth,h:im.naturalHeight};r(true);};im.onerror=()=>r(false);im.src=base+f;});
  // the picture: its size follows the screen (sharp on a 4K screen, never more than it needs)
  let W=0,Hh=0;
  function size(){const w=innerWidth,h=innerHeight;let k=1;try{const fe=window.frameElement;if(fe)k=fe.getBoundingClientRect().width/w||1;}catch(_){}
    const d=Math.min(3200/w,Math.max(.5,k*(window.devicePixelRatio||1)));const bw=Math.round(w*d),bh=Math.round(h*d);
    if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}W=w;Hh=h;}
  let st={t0c:-100,t0o:-100,wF:250,wT:250};let anim=false,raf=0;
  const now=()=>performance.now()/1000;
  function draw(t){if(!ready)return;size();g.viewport(0,0,cv.width,cv.height);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
    const green=H.dataset.vt==='g';g.uniform2f(U.res,W,Hh);g.uniform1f(U.tt,t);g.uniform1f(U.t0c,st.t0c);g.uniform1f(U.t0o,st.t0o);
    g.uniform1f(U.wF,st.wF);g.uniform1f(U.wT,st.wT);g.uniform1f(U.sc,st.sc||1);g.uniform1f(U.zk,st.zk||0);g.uniform1f(U.so,SO);g.uniform1f(U.bel,W*10/1600);
    /* v375: day ↔ evening the cloth changes over the same .8 s as everything else (it switched at once): the old cloth is drawn, the new one over it, fading in */const gm=gMix(green);
    /* v372: the lamp light sits round each lamp, where the lamp is on the screen */const lm=[...document.querySelectorAll('#vtFrame .vt-lamp')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.bottom-r.width/2];});
    const L1=lm[0]||[-9999,-9999],L2=lm[1]||L1;g.uniform4f(U.lp,L1[0],L1[1],L2[0],L2[1]);g.uniform1f(U.lr,W*230/2133);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    const pass=(T,gr,a)=>{const nat=T.w/T.h*Hh;g.uniform1f(U.natW,nat);g.uniform1f(U.uI,250/nat);g.uniform1f(U.green,gr);g.uniform1f(U.texW,T.tw||T.w);g.uniform1f(U.ga,a);g.bindTexture(g.TEXTURE_2D,T.t);g.drawArrays(g.TRIANGLES,0,pts.length/2);};
    [-1,1].forEach(s=>{g.uniform1f(U.side,s);g.uniform1f(U.wC,st.wc!=null?st.wc:WC(s));if(gm<1)pass(TX.iv,0,1);if(gm>0)pass(TX.gn,1,gm<1?gm:1);});}
  let gFrom=null,gTo=0,gT0=0;const gMix=green=>{const to=green?1:0;if(gFrom===null){gFrom=gTo=to;}if(to!==gTo){gFrom=gNow();gTo=to;gT0=performance.now();gRun();}return gNow();};
  function gNow(){if(gFrom===gTo)return gTo;const k=Math.min(1,(performance.now()-gT0)/800);const e=.5-.5*Math.cos(Math.PI*k);if(k>=1)gFrom=gTo;return gFrom+(gTo-gFrom)*e;}
  function gRun(){(function f(){if(gFrom===gTo)return;if(!anim)draw(0);oRAF2(f);})();}
  const oRAF2=window.requestAnimationFrame.bind(window);
  /* the two halves meet on the medallion's line: the left one reaches past it under the right one */const WC=s=>W/2+W*(s<0?44:6)/1600;
  function rest(){if(anim||!entered)return;const w=REST[mode()];st={t0c:-100,t0o:-100,wF:w,wT:w};draw(0);}
  // the same spring as on the card, to know when the two halves are wholly shut (no gap along the whole height)
  const spring=(x,z)=>{if(x<=0)return 0;const w=7.2,s=Math.sqrt(1-z*z);return 1-Math.exp(-z*w*x)*(Math.cos(w*s*x)+z/s*Math.sin(w*s*x));};
  function shutAfter(wF){const thr=(W-2*wF+W*8/1600)/(WC(-1)+WC(1)-2*wF);let last=0;
    for(let t=0;t<4;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,ZC(y));if(c<thr){last=t;break;}}}return last+1/60;}
  function settledAfter(){const wC=WC(-1),wT=st.wT;let last=0;
    for(let t=0;t<5;t+=1/60){for(let j=0;j<=10;j++){const y=j/10,o=spring((t-0.24*Math.pow(y,1.2))/1.05,0.72+(0.62-0.72)*y);if(Math.abs(1-o)*(wC-wT)>0.4){last=t;break;}}}return last+1/30;}
  // v369: the moment the closed curtains have wholly stopped swinging (the new screen is laid out only then: work laid on the
  // swing made the last of it stutter)
  function stillAfter(wF){const wc=WC(1),dw=wc-wF,lo=wF-dw*0.06,hi=wc+dw*0.06;let last=0;
    for(let t=0;t<5;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,ZC(y));const w=Math.min(hi,Math.max(lo,wF+dw*c));if(Math.abs(w-wc)>2){last=t;break;}}}return last+1/30;}
  /* v373: when the constructor has come in, the curtains slide out from both sides to their place with the same swing as when they
     close (they used to appear from nowhere) */
  let entered=false;
  function enter(){if(entered)return;size();const w=REST[mode()];anim=true;st={t0c:now(),t0o:1e9,wF:0,wT:w,wc:w};hold=false;run();
    const t=stillAfterTo(w);oST(()=>{anim=false;entered=true;rest();try{dispatchEvent(new Event('vt-drape-in'));}catch(_){}},t*1000);}
  function stillAfterTo(w){let last=0;for(let t=0;t<5;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,0.72+(0.62-0.72)*y);if(Math.abs(1-c)*w>0.4){last=t;break;}}}return last+1/30;}
  let hold=false;
  function loop(){raf=0;if(!anim||hold)return;draw(now());raf=oRAF(loop);}
  function run(){if(!raf)raf=oRAF(loop);}
  const API={ok:false,
    // close over the screen; cb once wholly shut
    close(from,cb){if(!entered){entered=true;anim=false;try{dispatchEvent(new Event('vt-drape-in'));}catch(_){}}size();const w=REST[from]||REST[mode()];anim=true;H.classList.add('vt-drape-go');st={t0c:now(),t0o:1e9,wF:w,wT:w,sc:SC,zk:1};run();
      /* v379: the new screen is put behind them the moment they meet (it is only shown, not built: the swing goes on undisturbed) */hold=false;const t=shutAfter(w)/SC+.03,ts=stillAfter(w)/SC;oST(()=>{try{cb&&cb();}catch(e){console.error(e);}},t*1000);oST(()=>{if(st.t0o>1e8){draw(now());hold=true;}},ts*1000);},
    // open onto the screen that is laid out behind; cb once still
    open(to,cb){size();hold=false;st.wT=REST[to]||REST[mode()];st.t0o=now();run();const t=settledAfter()/SO;
      oST(()=>{anim=false;H.classList.remove('vt-drape-go');rest();cb&&cb();},t*1000);},
    busy:()=>anim};
  window.OC_DRAPE=API;
  const put=()=>{if(!document.body){setTimeout(put,30);return;}document.body.appendChild(cv);
    Promise.all([load('iv','curtain-ivory.webp'),load('gn','curtain-green.webp')]).then(ok=>{if(ok.includes(false))return;ready=true;API.ok=true;H.classList.add('vt-drape-on');st={t0c:-100,t0o:-100,wF:0,wT:0,wc:0};draw(0);
      const t0=performance.now(),wait=()=>{if((!document.getElementById('vtStart')&&H.classList.contains('oc-shown')&&!H.classList.contains('vt-full')&&!H.classList.contains('vt-clip')&&!H.classList.contains('vt-nv'))||performance.now()-t0>60000)oST(enter,600);else oST(wait,120);};wait();});};
  put();
  // a new light (the lamp), a new screen without the curtains (moved by the keys of the sheet), a new size: drawn again at rest
  new MutationObserver(()=>{if(!anim)rest();}).observe(H,{attributes:true,attributeFilter:['data-vt','data-vtd','data-vtm']});
  addEventListener('resize',()=>{if(!anim)rest();});
  try{window.parent?.addEventListener?.('resize',()=>setTimeout(()=>{if(!anim)rest();},60));}catch(_){}
})();
