// v290 — живая бумага: what is paper on the desk moves as paper. A photograph taken off the sheet crumples into a ball that rolls into
// the lower left corner («вернуть» for ten seconds smooths it out again); a new photograph floats down from above the screen onto
// the stack; a sheet carried onto another chapter's plate folds in two and in two again and flies into it; a new page in «Так ляжет»
// comes down onto the last one; a letter from the family's archive glides into the lower right corner.
// The paper is drawn with WebGL (one whole bending surface), its shadow on a plain canvas under it; both exist only while something
// moves (or a ball waits to be given back) and are taken away after. The desk's own light lies on the paper: the window's shade by
// day and in the evening (the same picture the desk's paper is multiplied by), the night's dim warm tint at night.
(()=>{if(window.OCHERKI_PAPER)return;
const H=document.documentElement,rnd=(a,b)=>a+Math.random()*(b-a),ss=u=>u<=0?0:u>=1?1:u*u*(3-2*u),eio=u=>.5-.5*Math.cos(Math.PI*u),eo3=u=>1-Math.pow(1-u,3),ei2=u=>u*u;
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const mode=()=>H.classList.contains('sh-is-night')?'night':H.classList.contains('sh-is-evening')?'evening':'day';
let W=innerWidth,Hh=innerHeight,dpr=1,cvG=null,cvP=null,px=null,gl=null,GLX=null,fx=new Set(),looping=false,hold=0;

/* ---------- the desk's light, as a picture of the whole screen (the same one the paper on the desk is multiplied by) ---------- */
const LM={};
function lightMap(){const m=mode();if(m==='night')return null;const k=m+':'+W+'x'+Hh;if(LM[k]?.ok)return LM[k].c;if(LM[k])return null;
  const v=getComputedStyle(H).getPropertyValue(m==='evening'?'--ws-shade-e':'--ws-shade'),u=(v.match(/url\(\s*["']?(.*?)["']?\s*\)$/s)||[])[1];if(!u)return null;
  const e=LM[k]={ok:false,c:document.createElement('canvas')};e.c.width=Math.max(1,Math.round(W/2));e.c.height=Math.max(1,Math.round(Hh/2));
  const im=new Image();im.onload=()=>{try{const g=e.c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,e.c.width,e.c.height);/* (where the sun falls the shade is transparent: no shade, white) */g.drawImage(im,0,0,e.c.width,e.c.height);e.ok=true;e.v=1;}catch(_){}};im.src=u.replace(/\\"/g,'"');return null;}
// the night's paper is dimmer and warmer (measured on the manuscript's sheet: day 248·239·226, night 177·150·123)
const TINT={day:[1,1,1],evening:[1,1,1],night:[.72,.63,.55]};
// warm the light maps beforehand, so the first frame of a movement is lit already
const warm=()=>{try{lightMap();}catch(_){}try{loadImg(ENV);}catch(_){}};
(window.requestIdleCallback||(f=>setTimeout(f,1200)))(warm);new MutationObserver(()=>setTimeout(warm,50)).observe(H,{attributes:true,attributeFilter:['class']});

/* ---------- sound: paper made of noise, soft ---------- */
let ac=null,noise=null;
function audio(){if(ac)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();const n=ac.sampleRate*2,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);let last=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=w*.6+last*3;}noise=buf;}catch(_){ac=null;}}
const V=.55;
function burst(at,dur,f,q,gain,type='bandpass'){if(!ac||!noise)return;try{const t=ac.currentTime+at,s=ac.createBufferSource();s.buffer=noise;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain*V,t+Math.min(.01,dur*.3));g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(fl).connect(g).connect(ac.destination);s.start(t,Math.random()*1.5);s.stop(t+dur+.05);}catch(_){}}
function tone(at,f0,f1,dur,gain){if(!ac)return;try{const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain*V,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.05);}catch(_){}}
const sCrumple=(d,soft)=>{for(let i=0;i<(soft?14:26);i++)burst(Math.pow(Math.random(),.8)*d,rnd(.012,.04),rnd(1800,6500),rnd(.8,2.2),rnd(.04,soft?.09:.16));};
const sRoll=(d,g)=>burst(0,d,320,.6,g,'lowpass');
const sPlop=g=>{burst(0,.16,900,.7,.18*g,'lowpass');tone(0,150,70,.14,.1*g);};
const sWhoosh=d=>{if(!ac||!noise)return;try{const t=ac.currentTime,s=ac.createBufferSource();s.buffer=noise;const fl=ac.createBiquadFilter();fl.type='bandpass';fl.Q.value=.9;fl.frequency.setValueAtTime(500,t);fl.frequency.exponentialRampToValueAtTime(2600,t+d*.7);const g=ac.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09*V,t+d*.35);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(fl).connect(g).connect(ac.destination);s.start(t);s.stop(t+d+.05);}catch(_){}};
const sSlide=()=>burst(0,.32,1500,.8,.07);

/* ---------- the two canvases: made when something starts to move, taken away when all is still ---------- */
function size(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;Hh=innerHeight;if(cvG){for(const c of [cvG,cvP]){c.width=Math.round(W*dpr);c.height=Math.round(Hh*dpr);}}}
addEventListener('resize',()=>{size();if(ball?.reflow)ball.reflow();redraw();});
function ensure(){if(cvG){if(!cvG.isConnected)document.body.append(cvP,cvG);return !!GLX;}
  cvP=document.createElement('canvas');cvG=document.createElement('canvas');cvP.className='pp-cv pp-sh';cvG.className='pp-cv pp-gl';px=cvP.getContext('2d');size();document.body.append(cvP,cvG);
  try{gl=cvG.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true});GLX=gl?makeGL():null;}catch(_){GLX=null;}return !!GLX;}
function makeGL(){const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s;};
  const pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,`attribute vec3 p;attribute vec2 t;attribute vec3 n;attribute vec2 a;uniform vec2 res,ctr;uniform float F;varying vec2 vt;varying vec3 vn;varying vec2 va;
    void main(){float k=F/(F-p.z);vec2 s=ctr+(p.xy-ctr)*k;vt=t;vn=n;va=a;gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,clamp(-p.z/4000.,-1.,1.),1.);}`));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 vt;varying vec3 vn;varying vec2 va;uniform sampler2D tex,lmap;uniform float alpha,lmOn;uniform vec2 can;uniform vec3 back,tint;
    void main(){vec3 N=normalize(vn);bool bk=N.z<0.||va.y>.5;if(N.z<0.)N=-N;vec3 L=normalize(vec3(-.35,-.55,.76));float d=max(0.,dot(N,L));
      vec3 tx=texture2D(tex,vt).rgb;vec3 col=bk?mix(back,tx,.16):tx;col*=(.55+.55*d)*va.x;col+=vec3(1.,.97,.9)*pow(max(0.,dot(reflect(-L,N),vec3(0.,0.,1.))),18.)*.06;
      if(lmOn>.5)col*=texture2D(lmap,vec2(gl_FragCoord.x/can.x,1.-gl_FragCoord.y/can.y)).rgb;col*=tint;gl_FragColor=vec4(col*alpha,alpha);}`));
  gl.linkProgram(pr);gl.useProgram(pr);
  const A={p:gl.getAttribLocation(pr,'p'),t:gl.getAttribLocation(pr,'t'),n:gl.getAttribLocation(pr,'n'),a:gl.getAttribLocation(pr,'a')},U={};for(const k of ['res','ctr','F','tex','alpha','back','tint','lmOn','can','lmap'])U[k]=gl.getUniformLocation(pr,k);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const texs=new WeakMap();
  function tex(img){let t=texs.get(img);if(t&&!(img.v&&t.v!==img.v))return t;if(!t){t=gl.createTexture();texs.set(img,t);}t.v=img.v;gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);}catch(_){}for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;}
  function mesh(gx,gy){const nv=(gx+1)*(gy+1),P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),T=new Float32Array(nv*2),I=new Uint16Array(gx*gy*6);
    for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++){const k=j*(gx+1)+i;T[k*2]=i/gx;T[k*2+1]=j/gy;}
    let q=0;for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const a=j*(gx+1)+i,b=a+1,c=a+gx+2,d=a+gx+1;I.set([a,b,c,a,c,d],q);q+=6;}
    const bp=gl.createBuffer(),bn=gl.createBuffer(),bt=gl.createBuffer(),bi=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,bt);gl.bufferData(gl.ARRAY_BUFFER,T,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);
    const o=[0,0,0];
    return {gx,gy,P,
      set(fn){for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++){fn(i/gx,j/gy,o);const k=(j*(gx+1)+i)*3;P[k]=o[0];P[k+1]=o[1];P[k+2]=o[2];}
        for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++){const k=j*(gx+1)+i,l=j*(gx+1)+Math.max(0,i-1),r=j*(gx+1)+Math.min(gx,i+1),u=Math.max(0,j-1)*(gx+1)+i,d=Math.min(gy,j+1)*(gx+1)+i;
          const ax=P[r*3]-P[l*3],ay=P[r*3+1]-P[l*3+1],az=P[r*3+2]-P[l*3+2],bx=P[d*3]-P[u*3],by=P[d*3+1]-P[u*3+1],bz=P[d*3+2]-P[u*3+2];
          let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const L=Math.hypot(nx,ny,nz)||1;Nn[k*3]=nx/L;Nn[k*3+1]=ny/L;Nn[k*3+2]=nz/L;}},
      corner(i,j){const k=(j*gy*(gx+1)+i*gx)*3;return [P[k],P[k+1],P[k+2]];},
      draw(img,o={}){uni(img,o);if(A.a>=0){gl.disableVertexAttribArray(A.a);gl.vertexAttrib2f(A.a,1,0);}
        gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,P,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(A.p);gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,bn);gl.bufferData(gl.ARRAY_BUFFER,Nn,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(A.n);gl.vertexAttribPointer(A.n,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,bt);gl.enableVertexAttribArray(A.t);gl.vertexAttribPointer(A.t,2,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,bi);gl.drawElements(gl.TRIANGLES,gx*gy*6,gl.UNSIGNED_SHORT,0);}};}
  function uni(img,{alpha=1,back=[.95,.92,.86],ctr=[W/2,Hh/2]}={}){const lm=lightMap(),m=mode();
    gl.uniform3f(U.tint,...TINT[m]);gl.uniform1f(U.lmOn,lm?1:0);gl.uniform2f(U.can,cvG.width,cvG.height);
    if(lm){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex(lm));}gl.uniform1i(U.lmap,1);
    gl.uniform2f(U.res,W,Hh);gl.uniform2f(U.ctr,ctr[0],ctr[1]);gl.uniform1f(U.F,1400);gl.uniform1f(U.alpha,alpha);gl.uniform3f(U.back,...back);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex(img));gl.uniform1i(U.tex,0);}
  // v291: a faceted sheet — each little triangle flat, with its own light (crumpled paper has sharp creases, not a smooth skin); a
  // triangle may show the paper's white back, and a fold pressed in lies darker
  function meshF(gx,gy){const tri=[];for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const a=j*(gx+1)+i,b=a+1,c=a+gx+2,d=a+gx+1;if((i+j)%2)tri.push([a,b,d],[b,c,d]);else tri.push([a,b,c],[a,c,d]);}
    const nv=tri.length*3,P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),T=new Float32Array(nv*2),Aa=new Float32Array(nv*2),G=new Float32Array((gx+1)*(gy+1)*4),side=tri.map(()=>Math.random()<.24?1:0);
    tri.forEach((t,q)=>t.forEach((k,s)=>{const v=q*3+s;T[v*2]=(k%(gx+1))/gx;T[v*2+1]=Math.floor(k/(gx+1))/gy;}));
    const bp=gl.createBuffer(),bn=gl.createBuffer(),bt=gl.createBuffer(),ba=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bt);gl.bufferData(gl.ARRAY_BUFFER,T,gl.STATIC_DRAW);const o=[0,0,0,1];
    return {set(fn,backs){let k=0;for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++,k++){o[3]=1;fn(i/gx,j/gy,o,k);G[k*4]=o[0];G[k*4+1]=o[1];G[k*4+2]=o[2];G[k*4+3]=o[3];}
        tri.forEach((t,q)=>{const p0=t[0]*4,p1=t[1]*4,p2=t[2]*4,ax=G[p1]-G[p0],ay=G[p1+1]-G[p0+1],az=G[p1+2]-G[p0+2],bx=G[p2]-G[p0],by=G[p2+1]-G[p0+1],bz=G[p2+2]-G[p0+2];
          let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const L=Math.hypot(nx,ny,nz)||1;nx/=L;ny/=L;nz/=L;const ao=(G[p0+3]+G[p1+3]+G[p2+3])/3,sd=backs&&side[q]?1:0;
          for(let s=0;s<3;s++){const v=q*3+s,g=t[s]*4;P[v*3]=G[g];P[v*3+1]=G[g+1];P[v*3+2]=G[g+2];Nn[v*3]=nx;Nn[v*3+1]=ny;Nn[v*3+2]=nz;Aa[v*2]=ao;Aa[v*2+1]=sd;}});},
      draw(img,op={}){uni(img,op);
        gl.bindBuffer(gl.ARRAY_BUFFER,bp);gl.bufferData(gl.ARRAY_BUFFER,P,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(A.p);gl.vertexAttribPointer(A.p,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,bn);gl.bufferData(gl.ARRAY_BUFFER,Nn,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(A.n);gl.vertexAttribPointer(A.n,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,bt);gl.enableVertexAttribArray(A.t);gl.vertexAttribPointer(A.t,2,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,ba);gl.bufferData(gl.ARRAY_BUFFER,Aa,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(A.a);gl.vertexAttribPointer(A.a,2,gl.FLOAT,false,0,0);
        gl.drawArrays(gl.TRIANGLES,0,nv);}};}
  return {mesh,meshF,clear(){gl.viewport(0,0,cvG.width,cvG.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);}};}
function run(e){fx.add(e);if(!looping){looping=true;requestAnimationFrame(loop);}}
// a ball waiting to be given back is drawn with every frame while anything else moves; when all is still the last frame stays as it is
const restBall=()=>{const b=ball;if(!b||b.still||b.state!=='rest')return;floorShadow(b.x,b.floorY()+b.r*.82,b.r,.74);b.draw(b.x,b.floorY(),1,b.phi);};
function loop(now){px.setTransform(dpr,0,0,dpr,0,0);px.clearRect(0,0,W,Hh);GLX&&GLX.clear();restBall();for(const e of [...fx]){let r;try{r=e.draw(now);}catch(err){r=false;console.warn('paper',err);}if(r===false)fx.delete(e);}
  if(fx.size)requestAnimationFrame(loop);else{looping=false;if(!hold){px.clearRect(0,0,W,Hh);GLX&&GLX.clear();cvG.remove();cvP.remove();}}}
const redraw=()=>{if(!cvG||looping)return;run({draw:()=>false});};
const proj=(p,ctr)=>{const k=1400/(1400-p[2]);return [ctr[0]+(p[0]-ctr[0])*k,ctr[1]+(p[1]-ctr[1])*k];};
const shadeA=()=>mode()==='night'?.55:1;
// the soft shadow of a sheet in the air: under its corners, lower and wider the higher it is (drawn far off the screen, only its shadow
// brought back — the shape itself is never seen)
function sheetShadow(m,ctr,lift,alpha=1){const c=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>proj(m.corner(i,j),ctr)),mx=c.reduce((a,p)=>a+p[0],0)/4,my=c.reduce((a,p)=>a+p[1],0)/4;
  px.save();px.shadowColor=`rgba(30,16,4,${(.36-.16*lift)*alpha*shadeA()})`;px.shadowBlur=(5+38*lift)*dpr;px.shadowOffsetX=(2+16*lift)*dpr+30000*dpr;px.shadowOffsetY=(4+34*lift)*dpr;px.fillStyle='rgba(30,16,4,1)';px.beginPath();
  px.translate(-30000,0);c.forEach((p,i)=>{const q=[mx+(p[0]-mx)*.94,my+(p[1]-my)*.94];i?px.lineTo(...q):px.moveTo(...q);});px.closePath();px.fill();px.restore();}
function sheetPose(m,o){const cr=Math.cos(o.rz||0),sr=Math.sin(o.rz||0),cx_=Math.cos(o.rx||0),sx_=Math.sin(o.rx||0),cy_=Math.cos(o.ry||0),sy_=Math.sin(o.ry||0);
  m.set((u,v,out)=>{let x=(u-.5)*o.w,y=(v-.5)*o.h,z=0;const xn=(u-.5)*2,yn=(v-.5)*2;
    z+=-(o.bow||0)*(xn*xn-.33)*o.w*.13-(o.bowv||0)*(yn*yn-.33)*o.h*.09;
    if(o.curl){const d=(xn*(o.cu||1)+yn*(o.cv||1))/2;if(d>.3){const s=(d-.3)/.7;z+=o.curl*s*s*o.w*.42;x-=o.curl*s*s*s*o.w*.06*(o.cu||1);y-=o.curl*s*s*s*o.w*.06*(o.cv||1);}}
    let y1=y*cx_-z*sx_,z1=y*sx_+z*cx_;let x2=x*cy_+z1*sy_,z2=-x*sy_+z1*cy_;
    out[0]=o.x+x2*cr-y1*sr;out[1]=o.y+x2*sr+y1*cr;out[2]=(o.z||0)+z2;});}
function floorShadow(x,y,r,a){px.save();px.globalAlpha=a*shadeA();px.translate(x,y);px.scale(r*1.5,r*.42);const g=px.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(30,16,4,.5)');g.addColorStop(.4,'rgba(30,16,4,.3)');g.addColorStop(.75,'rgba(30,16,4,.08)');g.addColorStop(1,'rgba(30,16,4,0)');px.fillStyle=g;px.beginPath();px.arc(0,0,1,0,7);px.fill();px.restore();}

/* ---------- pictures: a photograph's image (drawn onto a canvas of its own, the size it has on the screen); a sheet drawn from its words ---------- */
const imgCache=new Map();
function loadImg(src){if(!src)return Promise.resolve(null);if(imgCache.has(src))return imgCache.get(src);const p=new Promise(res=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;});imgCache.set(src,p);if(imgCache.size>24)imgCache.delete(imgCache.keys().next().value);return p;}
// the photograph as it lies (covered to its frame), with the print's narrow white edge
function photoTex(img,w,h,edge){const c=document.createElement('canvas'),k=Math.min(2,Math.max(1,512/Math.max(w,h)));c.width=Math.max(2,Math.round(w*k));c.height=Math.max(2,Math.round(h*k));const g=c.getContext('2d');
  g.fillStyle='#fbf7ef';g.fillRect(0,0,c.width,c.height);const e=(edge||0)*k;if(img){const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height,bw=c.width-2*e,bh=c.height-2*e,s=Math.max(bw/iw,bh/ih);g.drawImage(img,(iw-bw/s)/2,(ih-bh/s)/2,bw/s,bh/s,e,e,bw,bh);}return c;}
// a sheet of the manuscript drawn from what is written on it: its paper, its title, its lines (as it is seen in the fan, small)
function sheetTex(el,w,h){const c=document.createElement('canvas'),k=Math.min(2,Math.max(.6,700/Math.max(w,h)));c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d'),CW=c.width,CH=c.height;
  const gr=g.createLinearGradient(0,0,CW,CH);gr.addColorStop(0,'#fbf6ec');gr.addColorStop(.6,'#f6eddd');gr.addColorStop(1,'#efe2cb');g.fillStyle=gr;g.fillRect(0,0,CW,CH);
  const ttl=(el?.querySelector?.('.rk-epr,h1,h2,h3')?.textContent||'').trim(),txt=((el?.querySelector?.('.rk-txt')||el)?.textContent||'').replace(/\s+/g,' ').trim(),fs=CW*.021,lh=fs*1.55,x0=CW*.12,x1=CW*.88;
  g.fillStyle='#3a2a1c';let y=CH*.12;if(ttl){g.font=`600 ${fs*1.25}px CormorantCy,Georgia,serif`;g.textAlign='center';g.fillText(ttl.slice(0,48),CW/2,y);y+=lh*1.6;}
  g.textAlign='left';g.font=`${fs}px CormorantCy,Georgia,serif`;g.globalAlpha=.85;const words=txt.slice(0,1600).split(' ');let line='';
  for(const wd of words){const t=line?line+' '+wd:wd;if(g.measureText(t).width>x1-x0){g.fillText(line,x0,y);y+=lh;line=wd;if(y>CH*.9)break;}else line=t;}if(line&&y<=CH*.9)g.fillText(line,x0,y);
  if(!txt){g.globalAlpha=.18;for(let yy=CH*.2;yy<CH*.88;yy+=lh){g.fillRect(x0,yy,(x1-x0)*rnd(.7,1),fs*.28);}}g.globalAlpha=1;return c;}

/* ---------- 1. a photograph taken off the sheet crumples into a ball, falls and rolls into the lower left corner; «вернуть» brings it back ---------- */
let ball=null,backT=0;const ui={};
function backUi(){if(ui.back)return;ui.back=document.createElement('div');ui.back.className='pp-back';ui.back.innerHTML='<button type="button">вернуть фото<i class="bar"></i></button>';
  ui.timer=document.createElementNS('http://www.w3.org/2000/svg','svg');ui.timer.setAttribute('class','pp-timer');ui.timer.setAttribute('viewBox','0 0 100 100');ui.timer.innerHTML='<circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" transform="rotate(-90 50 50)"/>';
  document.body.append(ui.timer,ui.back);ui.back.querySelector('button').addEventListener('click',e=>{e.stopPropagation();if(!dback())giveBack();});}
// v291: crumpled as paper is — it crinkles first into sharp little facets, then gathers into a lumpy ball with loose petals at its
// edges (the photograph and the white back both seen on its facets, the folds pressed in darker)
function crumpler(tex,w,h,r){const gx=14,gy=18,m=GLX.meshF(gx,gy),N=(gx+1)*(gy+1),J=new Float32Array(N),K=new Float32Array(N);for(let k=0;k<N;k++){J[k]=rnd(-1,1);K[k]=rnd(-1,1);}
  const L=[rnd(0,7),rnd(0,7),rnd(0,7)],ex=rnd(1.02,1.12),ey=rnd(.86,.96),pf=[rnd(1.5,3),rnd(0,7),rnd(2.5,5),rnd(0,7)];
  return function draw(cx0,cy0,c,phi,alpha=1,rot0=0,tw=w,th=h){const cr=ss(Math.min(1,c/.34)),E=ss(Math.max(0,(c-.16)/.84)),ph_=phi+rot0*(1-E),co=Math.cos(ph_),si=Math.sin(ph_),dim=Math.min(tw,th);
    m.set((u,v,o,k)=>{const fx_=(u-.5)*tw*(1-.07*cr),fy_=(v-.5)*th*(1-.07*cr),fz=K[k]*cr*dim*.032*(1-.5*E);
      const a=(u-.5)*2*Math.PI*.94,b=(v-.5)*Math.PI*.94,bd=Math.min(u,1-u,v,1-v);
      const pt=bd<.15?Math.max(0,(1-bd/.15)*(.45+.35*Math.sin(pf[0]*(u+v)*6.283+pf[1])+.25*Math.sin(pf[2]*(u-v)*6.283+pf[3]))):0;
      const lu=1+.12*Math.sin(2*a+L[0])*Math.cos(b)+.1*Math.sin(3*b+L[1])+.06*Math.sin(a+2*b+L[2])+J[k]*.13+pt*.55,rr=r*lu;
      const sx=rr*ex*Math.sin(a)*Math.cos(b),sy=rr*ey*Math.sin(b),sz=rr*Math.cos(a)*Math.cos(b)-r;
      const x=fx_*(1-E)+sx*E,y=fy_*(1-E)+sy*E,z=fz*(1-E)+sz*E;o[0]=cx0+x*co-y*si;o[1]=cy0+x*si+y*co;o[2]=z;
      o[3]=Math.max(.55,Math.min(1.12,1+(J[k]*.34-.1)*E+K[k]*.08*cr*(1-E)));},E>.62);
    m.draw(tex,{alpha,ctr:[cx0,cy0]});};}
// rect: where the photograph lies on the screen now; rot: its tilt (degrees); undo(): puts it back on the sheet (called once the sheet
// lies smooth again on the stack); home(): where the stack's top print lies (a rect with its tilt), so the paper smooths out into it
// exactly; gone(): the ten seconds are over
async function crumple({src,img,rect,rot=0,edge=0,undo,home,gone}={}){if(!rect)return;if(ball)forget(true);
  backUi();const w=rect.width,h=rect.height,cx0=rect.left+w/2,cy0=rect.top+h/2;
  if(still()||!ensure()){ball={still:true,undo,gone,cx0,cy0};showBack();return;}
  // it crumples where it was, then falls slowly as light paper does (a little sway, a slow turn) and lies under the place it was in,
  // after a bounce or two
  audio();const im=img||await loadImg(src),tex=photoTex(im,w,h,edge),r=Math.max(26,Math.min(64,w*.2)),restY=Math.min(Hh-r-30,cy0+h*.5-r*.5),restX=cx0+rnd(-14,14),t0=performance.now();sCrumple(.95);
  const b=ball={undo,home,gone,tex,draw:crumpler(tex,w,h,r),r,floorY:()=>restY,cx0,cy0,w,h,rot0:rot*Math.PI/180,phi:0,x:restX,state:'go'};
  b.reflow=()=>{if(b.state==='rest')showBack();};
  const dist=Math.max(0,restY-cy0),T1=1050,T2=Math.max(700,Math.min(1500,dist*1.7)),hb=Math.min(18,r*.32),B1=320,B2=210,sw=rnd(8,13)*(Math.random()<.5?1:-1),spin=rnd(.6,1.1)*(Math.random()<.5?1:-1);let landed=0;hold++;
  const shadow=(x,a)=>floorShadow(x,restY+r*.82,r,a);
  run({draw(now){if(ball!==b||b.state!=='go')return false;const t=now-t0;
    if(t<T1){const u=t/T1;shadow(cx0,.12*ss(u));b.draw(cx0,cy0,u,0,1,b.rot0);return;}
    if(t<T1+T2){const u=(t-T1)/T2,e=Math.pow(u,1.65),x=cx0+(restX-cx0)*u+Math.sin(u*Math.PI*2)*sw*(1-u*.6);b.phi=spin*u;shadow(x,.12+.62*e);b.draw(x,cy0+dist*e,1,b.phi);return;}
    if(!landed){landed=1;sPlop(.5);}
    const t2=t-T1-T2;b.x=restX;
    if(t2<B1){const k=t2/B1;b.phi=spin+.18*k*Math.sign(spin);shadow(restX,.74-.1*Math.sin(Math.PI*k));b.draw(restX,restY-Math.sin(Math.PI*k)*hb,1,b.phi);return;}
    if(landed<2){landed=2;sPlop(.25);}
    if(t2<B1+B2){const k=(t2-B1)/B2;b.phi=spin+(.18+.06*k)*Math.sign(spin);shadow(restX,.74-.05*Math.sin(Math.PI*k));b.draw(restX,restY-Math.sin(Math.PI*k)*hb*.32,1,b.phi);return;}
    b.state='rest';showBack();}});}
function showBack(){const b=ball;if(!b)return;const bk=ui.back,tm=ui.timer;
  if(!b.still){const r=b.r,fy=b.floorY();Object.assign(bk.style,{left:(b.x+r*1.15+14)+'px',top:(fy-17)+'px'});Object.assign(tm.style,{left:(b.x-r*1.2-9)+'px',top:(fy-r*1.2-9)+'px',width:(2.4*r+18)+'px',height:(2.4*r+18)+'px'});tm.classList.add('on');
    tm.querySelector('circle').animate([{strokeDashoffset:0},{strokeDashoffset:100}],{duration:10000,easing:'linear',fill:'forwards'});
}
  else Object.assign(bk.style,{left:Math.max(16,b.cx0-60)+'px',top:(b.cy0-17)+'px'});
  bk.classList.add('on');const bar=bk.querySelector('.bar');bar.getAnimations().forEach(a=>a.cancel());bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:10000,easing:'linear',fill:'forwards'});
  clearTimeout(backT);backT=setTimeout(()=>forget(),10000);}
function hideUi(){ui.back?.classList.remove('on');ui.timer?.classList.remove('on');}
function forget(now){const b=ball;if(!b)return;clearTimeout(backT);hideUi();ball=null;try{b.gone?.();}catch(_){}
  if(b.still){return;}hold=Math.max(0,hold-1);if(now||b.state!=='rest'){b.state='gone';redraw();return;}
  b.state='gone';const t0=performance.now();run({draw(t){const u=Math.min(1,(t-t0)/700),fy=b.floorY();floorShadow(b.x,fy+b.r*.82,b.r,.74*(1-u));b.draw(b.x,fy+u*6,1,b.phi,1-u);if(u>=1)return false;}});}
// v291: the ball rises from where it lies and smooths out on its way straight into the stack's top print — its size and its tilt — and
// lies there until the print under it shows the same photograph (it came down in the middle and changed its size after: a jerk)
function giveBack(){const b=ball;if(!b||b.state==='back')return;clearTimeout(backT);hideUi();
  if(b.still){ball=null;try{b.undo?.();}catch(_){}return;}
  b.state='back';ball=null;hold=Math.max(0,hold-1);
  let hm=null;try{hm=b.home?.()||null;}catch(_){}const hx=hm?hm.left+hm.width/2:b.cx0,hy=hm?hm.top+hm.height/2:b.cy0,tw=hm?hm.width:b.w,th=hm?hm.height:b.h,rot=hm?(hm.rot||0)*Math.PI/180:b.rot0;
  const t0=performance.now(),sx=b.x,sy=b.floorY(),sp=b.phi,T=1250,TH=320,TF=220;audio();sCrumple(.9,1);let put=0;
  run({draw(now){const t=now-t0,u=Math.min(1,t/T),e=eio(u),c=1-ss(Math.max(0,(u-.12)/.88));
    if(u<1){const x=sx+(hx-sx)*e,y=sy+(hy-sy)*e-Math.sin(Math.PI*u)*Math.min(90,Math.abs(sy-hy)*.3+30);floorShadow(sx+(hx-sx)*e,sy+b.r*.82,b.r,.74*(1-ss(u*1.6)));b.draw(x,y,c,sp*(1-e),1,rot,tw,th);return;}
    if(!put){put=now;try{b.undo?.();}catch(_){}}
    const k=now-put;b.draw(hx,hy,0,0,k<TH?1:Math.max(0,1-(k-TH)/TF),rot,tw,th);if(k>=TH+TF)return false;}});}

/* ---------- 2. a new photograph floats down from above the screen onto the stack ---------- */
async function fallIn({src,img,rect,rot=0,edge=0,done}={}){if(!rect){done?.();return;}if(still()||!ensure()){done?.();return;}
  audio();const im=img||await loadImg(src),w=rect.width,h=rect.height,tx=rect.left+w/2,ty=rect.top+h/2,tex=photoTex(im,w,h,edge);
  const m=GLX.mesh(26,36),sx=tx+W*rnd(.14,.24),sy=-h*.9,c1x=tx+W*rnd(.04,.1),c1y=ty-Hh*rnd(.3,.4),r1=rot*Math.PI/180,rot0=rnd(.3,.5)*(Math.random()<.7?1:-1),T=1750,t0=performance.now();
  const f1=rnd(.9,1.25),f2=rnd(.8,1.15),f3=rnd(1.1,1.5),p1=rnd(0,6),p2=rnd(0,6),cu=Math.random()<.5?1:-1;sWhoosh(1.6);
  return new Promise(res=>run({draw(now){const u=Math.min(1,(now-t0)/T),e=1-Math.pow(1-u,2.2),q=1-e,dec=Math.pow(1-ss(u),1.1);
    let bx=q*q*sx+2*q*e*c1x+e*e*tx,by=q*q*sy+2*q*e*c1y+e*e*ty;bx+=Math.sin(2*Math.PI*u*f1+p1)*dec*26;
    const sc=.6+.4*ss(Math.min(1,e*1.08)),o={x:bx,y:by,w:w*sc,h:h*sc,rz:rot0*(1-ss(e))+r1*ss(e)+.09*Math.sin(2*Math.PI*u*f2+p2)*dec,
      rx:.42*Math.sin(2*Math.PI*u*f1+.6)*dec,ry:.38*Math.sin(2*Math.PI*u*f2+1.7)*dec,bow:.55*Math.sin(2*Math.PI*u*f3)*dec,bowv:.25*Math.sin(2*Math.PI*u*f2+.4)*dec,
      curl:.55*Math.max(0,Math.sin(2*Math.PI*u*f3*.7+.4))*dec,cu,cv:-1};
    sheetPose(m,o);sheetShadow(m,[bx,by],1-ss(e),ss(Math.min(1,u*1.6)));m.draw(tex,{ctr:[bx,by]});
    if(u>=1){sPlop(.5);try{done?.();}catch(_){}res();return false;}}}));}

/* ---------- 3. a sheet carried onto another chapter: its corner lifts, it folds in two and in two again, and flies into the plate,
   which grows a little to take it ---------- */
function fold({el,tex,rect,to,bump,done}={}){if(!rect||!to){done?.();return;}
  const T=tex||sheetTex(el,rect.width,rect.height);const doBump=()=>{if(!bump)return;try{bump.animate([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.35},{transform:'scale(1)'}],{duration:700,easing:'cubic-bezier(.3,0,.3,1)',composite:'add'});}catch(_){}burst(.05,.06,2400,1.2,.06);};
  if(still()||!ensure()){doBump();done?.();return;}
  audio();const w=rect.width,h=rect.height,sx=rect.left+w/2,sy=rect.top+h/2,ex=to.left+to.width/2,ey=to.top+to.height/2;
  const m=GLX.mesh(26,36),TL=220,TF=440,TP=60,TV=1250,t0=performance.now(),dir=ex>sx?1:-1,th=1.2;
  const px0=sx+w/4,py0=sy+h/4,P=[[px0,py0],[px0+dir*w*.35,py0-h*.45],[ex-dir*w*.3,ey+h*.25],[ex,ey]],f1=rnd(.8,1.1),f2=rnd(1,1.4);
  const bz=(u,i)=>{const q=1-u;return q*q*q*P[0][i]+3*q*q*u*P[1][i]+3*q*u*u*P[2][i]+u*u*u*P[3][i];},
    bd=(u,i)=>{const q=1-u;return 3*q*q*(P[1][i]-P[0][i])+6*q*u*(P[2][i]-P[1][i])+3*u*u*(P[3][i]-P[2][i]);};
  const fd=o=>m.set((u,v,out)=>{let x=(u-.5)*w,y=(v-.5)*h,z=0;const A=o.A,B=o.B;
      if(x<0){const fl=Math.sin(A)*Math.sin(Math.PI*(-x/(w/2)))*w*.03;z=(-x*Math.sin(A)+fl)*.3+th*A/Math.PI;x=x*Math.cos(A);}
      if(y<0){const fl=Math.sin(B)*Math.sin(Math.PI*(-y/(h/2)))*h*.025,y0=y,z0=z/.3;y=y0*Math.cos(B)+z0*Math.sin(B);z=(-y0*Math.sin(B)+z0*Math.cos(B)+fl)*.3+3*th*B/Math.PI;}
      x-=w/4;y-=h/4;const xn=x/(w/4);z+=-(o.bow||0)*(xn*xn-.33)*w*.03;
      const cr=Math.cos(o.rz),sr=Math.sin(o.rz),cx_=Math.cos(o.rx),sx_=Math.sin(o.rx),cy_=Math.cos(o.ry),sy_=Math.sin(o.ry);
      const y1=y*cx_-z*sx_,z1=y*sx_+z*cx_,x2=x*cy_+z1*sy_,z2=-x*sy_+z1*cy_;
      out[0]=o.x+x2*cr-y1*sr;out[1]=o.y+x2*sr+y1*cr;out[2]=o.z+z2;});
  const hull=(ctr,al,lift)=>{const g=[];for(const v of [0,.5,1])for(const u of [0,.5,1]){const i=Math.round(u*m.gx),j=Math.round(v*m.gy),k=(j*(m.gx+1)+i)*3;g.push(proj([m.P[k],m.P[k+1],m.P[k+2]],ctr));}
    g.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];
    for(const q of g){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q);}
    for(const q of g.slice().reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q);}
    const Hl=lo.slice(0,-1).concat(up.slice(0,-1));
    px.save();px.shadowColor=`rgba(30,16,4,${(.34-.16*lift)*al*shadeA()})`;px.shadowBlur=(5+30*lift)*dpr;px.shadowOffsetX=(2+14*lift)*dpr+30000*dpr;px.shadowOffsetY=(4+28*lift)*dpr;
    px.fillStyle='#000';px.translate(-30000,0);px.beginPath();Hl.forEach((q,i)=>i?px.lineTo(...q):px.moveTo(...q));px.closePath();px.fill();px.restore();};
  // the far end of the flight: as deep as makes the packet the plate's size
  const zEnd=1400*(1-1/Math.max(.05,Math.min(1,(to.width*.9)/(w/2))));/* (k=F/(F-z): the packet shrinks to the plate's width going away) */
  let rzS=0,lt=t0,c1=0,c2=0,wh=0,bumped=0;
  run({draw(now){const t=Math.max(0,now-t0),dt=Math.min(.05,(now-lt)/1000);lt=now;
    const o={x:px0,y:py0,z:0,A:0,B:0,rz:0,rx:0,ry:0,bow:0};let lift=0,al=1,u0=0;
    const tA=t-TL,tB=tA-TF-TP,tV=tB-TF;
    o.z=6*ss(Math.min(1,t/TL));lift=.1*ss(Math.min(1,t/TL));
    if(tA>0){o.A=Math.PI*eio(Math.min(1,tA/TF));if(!c1){c1=1;sSlide();}}
    if(tB>0){o.B=Math.PI*eio(Math.min(1,tB/TF));if(!c2){c2=1;sSlide();burst(0,.05,3400,1.4,.08);}}
    if(tV>0){const u=Math.min(1,tV/TV);u0=u;if(!wh){wh=1;burst(0,.05,3000,1.4,.08);sWhoosh(TV/1000);}
      const pe=eio(u),env=ss(Math.min(1,u/.25))*(1-ss(Math.max(0,(u-.8)/.2)));
      o.x=bz(pe,0);o.y=bz(pe,1);const vx=bd(pe,0),vy=bd(pe,1),want=.6*Math.atan(vx/(Math.abs(vy)+W*.5))*env;rzS+=(want-rzS)*(1-Math.exp(-dt/.16));
      o.rz=rzS;o.z=6+(zEnd-6)*Math.pow(pe,1.15);o.rx=.18*Math.sin(2*Math.PI*u*f1)*env;o.ry=.16*Math.sin(2*Math.PI*u*f2+.9)*env;o.bow=.6*Math.sin(Math.PI*u)*env;
      lift=.1+.5*Math.sin(Math.PI*Math.min(1,u*1.3));al=u<.85?1:1-ss((u-.85)/.15);}
    fd(o);hull([o.x,o.y],al,lift);m.draw(T,{back:[.88,.82,.73],alpha:al,ctr:[o.x,o.y]});if(u0>=.86&&!bumped){bumped=1;doBump();}
    if(u0>=1){try{done?.();}catch(_){}return false;}}});}

/* ---------- 4. a new page in «Так ляжет»: it comes down onto the last one leaning a little, its corner lifted, and settles flat ---------- */
// a clean page of the book's paper (the page's own print develops on it once it lies: drawn from its words it never matched the
// book's columns and type)
function blankTex(w,h){const c=document.createElement('canvas'),k=Math.min(1,400/Math.max(w,h));c.width=Math.max(2,Math.round(w*k));c.height=Math.max(2,Math.round(h*k));const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,c.width,c.height);
  gr.addColorStop(0,'#fcf9f3');gr.addColorStop(1,'#f4ede1');g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);return c;}
async function page({src,img,tex,el,blank,rect,done}={}){if(!rect){done?.();return;}if(still()||!ensure()){done?.();return;}
  audio();const w=rect.width,h=rect.height,T=tex||(blank?blankTex(w,h):src||img?photoTex(img||await loadImg(src),w,h,0):sheetTex(el,w,h)),m=GLX.mesh(24,24),t0=performance.now(),D=blank?650:el?1100:900;sSlide();
  return new Promise(res=>run({draw(now){const u=Math.min(1,(now-t0)/D),e=eo3(u),q=1-e,o={x:rect.left+w/2+18*q,y:rect.top+h/2-34*q,z:40*q,w,h,rz:.05*q,rx:.32*q,curl:.45*q,cu:1,cv:-1,bow:.1*q};
    const al=Math.min(1,u*3.5)*(el||blank?1-ss((u-.72)/.28):1);sheetPose(m,o);sheetShadow(m,[o.x,o.y],.45*q,al);m.draw(T,{alpha:al,ctr:[o.x,o.y]});
    if(u>=1){try{done?.();}catch(_){}res();return false;}}}));}

/* ---------- 5. a letter from the family's archive: it glides like a paper plane into the lower right corner, where it waits with its
   count (brass) and a breathing glow; a press shows what came ---------- */
const ENV='assets/paper/envelope.webp?v=1';let envImg=null,lt={};
function letterUi(){if(lt.ic)return;const ic=lt.ic=document.createElement('div');ic.className='pp-ic';ic.setAttribute('role','button');ic.setAttribute('aria-label','Новое в архиве семьи');ic.tabIndex=0;
  ic.innerHTML=`<span class="gw"><i></i></span><img src="${ENV}" alt=""><b></b>`;const card=lt.card=document.createElement('div');card.className='pp-card';card.innerHTML='<h3>Новое в архиве семьи</h3><ul></ul><div class="acts"><button type="button">прочитано</button></div>';
  document.body.append(ic,card);envImg=ic.querySelector('img');
  const open=e=>{e.stopPropagation();if(!ic.classList.contains('on'))return;paintL();card.classList.toggle('on');};ic.addEventListener('click',open);ic.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')open(e);});
  card.addEventListener('click',e=>e.stopPropagation());
  card.querySelector('button').addEventListener('click',()=>{lt.unread=0;lt.items.forEach(m=>m.new=0);ic.classList.remove('unread');paintL();setTimeout(()=>card.classList.remove('on'),450);});
  addEventListener('click',()=>card.classList.remove('on'));addEventListener('blur',()=>card.classList.remove('on'));/* (a press on the sheet goes into its frame: the window loses focus) */lt.unread=0;lt.items=[];lt.mi=0;}
const MSG=[['Голос','Тётя Галя: «Как мы ехали в Крым, 1974»'],['Письмо','Сергей прислал фото дома в Кузьмичах'],['Правка','Мама: «год свадьбы — 1952, а не 1953»'],['Вопрос недели','Лена ответила: «Что пекла бабушка по воскресеньям?»'],['Голос','Дядя Миша: про часы прадеда'],['Письмо','Оля: письмо деда с фронта, 1943']];
const escH=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function paintL(){lt.card.querySelector('ul').innerHTML=lt.items.slice(0,6).map(m=>`<li class="${m.new?'new':''}"><small>${escH(m.k)}</small>${escH(m.t)}</li>`).join('')||'<li>Пока ничего нового</li>';}
function arrive(list){try{dispatchEvent(new CustomEvent('oc-letter',{detail:{n:list.length}}));}catch(_){}const ic=lt.ic;if(!ic.classList.contains('on')){ic.style.transition='none';ic.classList.add('on');void ic.offsetWidth;ic.style.transition='';}
  list.forEach(m=>lt.items.unshift({k:m[0],t:m[1],new:1}));lt.unread+=list.length;ic.querySelector('b').textContent=lt.unread;ic.classList.add('on','unread');paintL();}
let flight=null,pend=[];
function drawEnv(g,x,y,w,rot,bow,alpha){const e=envImg;if(!e?.naturalWidth)return;const N=36,h=w*e.naturalHeight/e.naturalWidth,night=mode()==='night',sh=night?.38:mode()==='evening'?.12:0;g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=alpha;
  const off=u=>bow*h*.42*(u*u-.33),xs=[0];for(let i=0;i<N;i++){const u0=-1+2*i/N,u1=-1+2*(i+1)/N,dy=off(u1)-off(u0),dx=w/N;xs.push(xs[i]+Math.sqrt(Math.max(1,dx*dx-dy*dy)));}
  const sx0=-xs[N]/2;g.save();g.globalAlpha=alpha*.3*shadeA();g.translate(0,h*.62);g.scale(xs[N]*.5,h*.2);const sg=g.createRadialGradient(0,0,0,0,0,1);sg.addColorStop(0,'rgba(42,24,8,1)');sg.addColorStop(.45,'rgba(42,24,8,.55)');sg.addColorStop(1,'rgba(42,24,8,0)');g.fillStyle=sg;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();
  for(let i=0;i<N;i++){const u0=-1+2*i/N,u1=-1+2*(i+1)/N,a=sx0+xs[i],b=sx0+xs[i+1],y0=off(u0),y1=off(u1),sw=e.naturalWidth/N,k=(y1-y0)/Math.max(.5,b-a);
    g.save();g.transform(1,k,0,1,0,y0-k*a);g.drawImage(e,sw*i,0,sw+.6,e.naturalHeight,a,-h/2,b-a+.6,h);const lum=Math.max(-1,Math.min(1,k*2.2));g.fillStyle=lum>0?`rgba(40,22,6,${lum*.28})`:`rgba(255,246,226,${-lum*.22})`;g.fillRect(a,-h/2,b-a+.6,h);
    if(sh){g.fillStyle=`rgba(20,12,30,${sh})`;g.fillRect(a,-h/2,b-a+.6,h);}g.restore();}g.restore();}
const cornerPt=()=>{const r=lt.ic.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width||64];};
function wob(){const k=[...Array(3)].map(()=>({f:rnd(.35,1.9),p:rnd(0,7),a:rnd(.5,1)}));const s=k.reduce((a,b)=>a+b.a,0);return t=>k.reduce((a,b)=>a+b.a*Math.sin(b.f*t+b.p),0)/s;}
function lpath(f,t){let k=1,t0=0;while(k<f.pts.length-1&&t>t0+f.pts[k][2]){t0+=f.pts[k][2];k++;}const A=f.pts[k-1],B=f.pts[k],u=Math.max(0,Math.min(1,(t-t0)/B[2])),sn=Math.sin(Math.PI*u);return [A[0]+(B[0]-A[0])*eio(u),Math.min(f.yMax,A[1]+(B[1]-A[1])*eio(u)+B[3]*sn*sn)];}
function pose(f,t){const h=16,[x,y]=lpath(f,t),p0=lpath(f,Math.max(0,t-h)),p1=lpath(f,t+h);const vx=(p1[0]-p0[0])/(2*h)*1000,vy=(p1[1]-p0[1])/(2*h)*1000,ay=(p1[1]-2*y+p0[1])/(h*h)*1e6;
  const L=f.pts[f.pts.length-1][2],fade=t>f.T-L?1-ss((t-(f.T-L))/L*1.6-.35):1;
  return {x,y,rot:.95*Math.atan(vy/(Math.abs(vx)+f.w*1.54))*(vx/(Math.abs(vx)+f.w*1.4))*fade,bow:(Math.max(-.28,Math.min(.28,ay/(Hh*2.2)))+.04*f.nb(t/1000*2))*fade};}
function letter(list){letterUi();if(!Array.isArray(list)||!list.length){list=[MSG[lt.mi++%MSG.length]];}
  if(flight){pend.push(...list);return;}
  if(!envImg.complete){let k=0;const go=()=>{if(k++)return;letter(list);};envImg.addEventListener('load',go,{once:true});envImg.addEventListener('error',()=>{if(!k++)arrive(list);},{once:true});setTimeout(go,2500);return;}
  if(still()||!envImg.naturalWidth||!ensure()){arrive(list);return;}
  audio();const [tx,ty]=cornerPt(),w=Math.min(118,Math.max(80,W*.072)),N=Math.random()<.5?4:5,c=Math.max(W*.2,Math.min(W*.8,tx-W*.15)),lo=w*.8,hi=W-w*.8,yMax=Hh-w*.55;
  let s=Math.random()<.5?1:-1;const pts=[];let x0=Math.max(lo,Math.min(hi,c-s*rnd(.12,.24)*W)),y0=-w*.8;pts.push([x0,y0]);
  for(let k=1;k<=N;k++){let x,y;if(k===N){x=tx;y=ty;}else{x=Math.max(lo,Math.min(hi,c+s*rnd(.07,.17)*W));y=Math.min(yMax-.06*Hh,Math.max(w*.6,y0+(ty-y0)*Math.pow(k/N,.85)+rnd(-.04,.04)*Hh));}
    const prev=pts[k-1];if(Math.abs(x-prev[0])<W*.06&&k<N)x=Math.max(lo,Math.min(hi,prev[0]+s*W*.1));const dist=Math.hypot(x-prev[0],y-prev[1]),d=Math.max(.75,Math.min(1.5,.55+dist/(W*.28)))*rnd(.9,1.15)*1000;
    pts.push([x,y,d,k===N?-rnd(.03,.06)*Hh:rnd(.035,.11)*Hh]);s=-s;}
  const f=flight={t0:performance.now(),list,w,T:pts.slice(1).reduce((a,p)=>a+p[2],0),T2:620,pts,yMax,nb:wob()};sWhoosh(1.2);
  run({draw(now){const t=Math.max(0,now-f.t0),g=px;
    if(t<f.T){const p=pose(f,t),dt=Math.min(.05,(now-(f.pn||now))/1000);f.pn=now;const kk=f.sr==null?1:1-Math.exp(-dt/.16);f.sr=f.sr==null?p.rot:f.sr+(p.rot-f.sr)*kk;f.sb=f.sb==null?p.bow:f.sb+(p.bow-f.sb)*kk;f.last={x:p.x,y:p.y,rot:f.sr,bow:f.sb};drawEnv(g,p.x,p.y,f.w,f.sr,f.sb,Math.min(1,t/220));return;}
    if(t<f.T+f.T2){const u=(t-f.T)/f.T2,e=1-Math.pow(1-u,3),p=f.last,dec=1-e,[tx,ty,tw]=cornerPt();drawEnv(g,p.x+(tx-p.x)*e,p.y+(ty-p.y)*e,f.w+(tw-f.w)*e,p.rot*dec,p.bow*dec,1);return;}
    flight=null;arrive(f.list);sPlop(1);if(pend.length){const a=pend.splice(0);setTimeout(()=>letter(a),900);}return false;}});}

/* ---------- v292: dust — what is taken away (a photograph off the stack, a sheet off the manuscript) dissolves into fine dust that
   drifts off up and to the right, from its left edge to its right (as a message deleted in Telegram); «вернуть» gathers the dust back
   into the place it goes to, at that place's own size and tilt, and the thing is put back the moment the last grain arrives ---------- */
let dz=null,dcv=null,dbackT=0;
function dcanvas(){if(!dcv){dcv=document.createElement('canvas');dcv.className='pp-cv pp-dust';document.body.appendChild(dcv);}
  const r=Math.min(2,devicePixelRatio||1);if(dcv.width!==Math.round(innerWidth*r)||dcv.height!==Math.round(innerHeight*r)){dcv.width=Math.round(innerWidth*r);dcv.height=Math.round(innerHeight*r);}
  const g=dcv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,innerWidth,innerHeight);return g;}
function dgrains(tex,w,h){const n=Math.max(1,Math.min(7000,w*h/9)),cell=Math.max(2.4,Math.sqrt(w*h/n)),cols=Math.max(1,Math.round(w/cell)),rows=Math.max(1,Math.round(h/cell)),cw=w/cols,ch=h/rows;
  const sm=document.createElement('canvas');sm.width=cols;sm.height=rows;const sg=sm.getContext('2d');sg.drawImage(tex,0,0,cols,rows);let d=null;try{d=sg.getImageData(0,0,cols,rows).data;}catch(_){}
  const G=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const k=(j*cols+i)*4;const u=(i+.5)/cols,v=(j+.5)/rows;
    G.push({i,j,u,v,c:d?`rgb(${d[k]},${d[k+1]},${d[k+2]})`:'#e9dcc4',st:Math.min(.62,u*.5+Math.random()*.14+(1-v)*.04),dx:rnd(30,150),dy:-rnd(20,130),sw:rnd(-14,14),z:rnd(.5,1)});}
  return {G,cols,rows,cw,ch};}
const at=(cx,cy,rot,w,h,u,v)=>{const x=(u-.5)*w,y=(v-.5)*h,co=Math.cos(rot),si=Math.sin(rot);return [cx+x*co-y*si,cy+x*si+y*co];};
const dclipOut=(g,cx,cy,rot,w,h,cells,cols,rows)=>{g.save();g.translate(cx,cy);g.rotate(rot);const cw=w/cols,ch=h/rows;cells.forEach(q=>g.clearRect(-w/2+q.i*cw-.3,-h/2+q.j*ch-.3,cw+.6,ch+.6));g.restore();};
// rect: where it lies on the screen; rot: its tilt (degrees); label: the words of the button; undo(): puts it back; home(): where it goes
// back to (a rect with its tilt), else the place it was; gone(): ten seconds are over
async function dust({src,img,tex,el,rect,rot=0,label='вернуть',undo,home,gone,hold=450}={}){if(!rect){return;}if(dz)dforget();
  backUi();const w=rect.width,h=rect.height,cx=rect.left+w/2,cy=rect.top+h/2,r0=rot*Math.PI/180;
  let T=tex;if(!T){const im=img||(src?await loadImg(src):null);T=im?photoTex(im,w,h,0):(el?sheetTex(el,w,h):null);}
  const z=dz={undo,home,gone,label,hold,cx,cy,w,h,r0,T,state:'go',still:still()||!T};
  if(z.still){dshow();return;}
  const D=dgrains(T,w,h);z.D=D;
  // the whole picture on its own canvas, the grains that have gone cut out of it as they go
  const whole=document.createElement('canvas');whole.width=T.width;whole.height=T.height;whole.getContext('2d').drawImage(T,0,0);
  const kx=T.width/w,ky=T.height/h,DUR=900,LIFE=.45,t0=performance.now();sDust(.5);
  const step=now=>{if(dz!==z||z.state!=='go')return;const u=(now-t0)/DUR,g=dcanvas();const cut=[];
    D.G.forEach(q=>{if(!q.cut&&u>=q.st){q.cut=1;cut.push(q);}});
    if(cut.length){const wg=whole.getContext('2d');cut.forEach(q=>wg.clearRect(q.i*D.cw*kx-.5,q.j*D.ch*ky-.5,D.cw*kx+1,D.ch*ky+1));}
    g.save();g.translate(cx,cy);g.rotate(r0);g.drawImage(whole,-w/2,-h/2,w,h);g.restore();
    let live=0;D.G.forEach(q=>{if(!q.cut)return;const k=(u-q.st)/LIFE;if(k>=1)return;live++;const e=1-Math.pow(1-k,2),[x,y]=at(cx,cy,r0,w,h,q.u,q.v);
      g.globalAlpha=(1-k)*(1-k)*.95;g.fillStyle=q.c;const sz=Math.max(.8,D.cw*(1-.55*k)*q.z);g.fillRect(x+q.dx*e+Math.sin(k*5+q.sw)*q.sw*.3*k,y+q.dy*e,sz,sz);});
    g.globalAlpha=1;
    if(u<1||live)requestAnimationFrame(step);else{g.clearRect(0,0,innerWidth,innerHeight);z.state='rest';}};
  requestAnimationFrame(step);dshow();}
function dshow(){const z=dz;if(!z)return;const bk=ui.back;bk.querySelector('button').firstChild.nodeValue=z.label;
  Object.assign(bk.style,{left:Math.max(12,Math.min(innerWidth-160,z.cx-60))+'px',top:Math.max(12,Math.min(innerHeight-50,z.cy-17))+'px'});
  bk.classList.add('on');const bar=bk.querySelector('.bar');bar.getAnimations().forEach(a=>a.cancel());const an=bar.animate([{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:10000,easing:'linear',fill:'forwards'});
  // the time stops while the pointer is over the button
  let left=10000,from=performance.now();const arm=()=>{clearTimeout(dbackT);from=performance.now();dbackT=setTimeout(()=>dforget(),left);};arm();
  bk.onpointerenter=()=>{if(dz!==z)return;clearTimeout(dbackT);left=Math.max(1500,left-(performance.now()-from));an.pause();};
  bk.onpointerleave=()=>{if(dz!==z)return;an.play();arm();};}
function dforget(){const z=dz;if(!z)return;clearTimeout(dbackT);hideUi();dz=null;z.state='gone';try{z.gone?.();}catch(_){}if(dcv){try{dcv.getContext('2d').clearRect(0,0,dcv.width,dcv.height);}catch(_){}}}
function dback(){const z=dz;if(!z)return false;clearTimeout(dbackT);hideUi();dz=null;
  if(z.still||!z.D){try{z.undo?.();}catch(_){}return true;}z.state='back';
  let hm=null;try{hm=z.home?.()||null;}catch(_){}const tx=hm?hm.left+hm.width/2:z.cx,ty=hm?hm.top+hm.height/2:z.cy,tw=hm?hm.width:z.w,th=hm?hm.height:z.h,tr=hm?(hm.rot||0)*Math.PI/180:z.r0;
  const D=z.D,T=z.T,kx=T.width/D.cols,ky=T.height/D.rows,built=document.createElement('canvas');built.width=T.width;built.height=T.height;const bg=built.getContext('2d');
  const DUR=760,LIFE=.5,t0=performance.now();sDust(.4);let put=0;
  D.G.forEach(q=>{q.bs=Math.min(.5,(1-q.u)*.42+Math.random()*.08);q.in=0;});
  const step=now=>{const u=(now-t0)/DUR,g=dcanvas();
    D.G.forEach(q=>{if(!q.in&&u>=q.bs+LIFE){q.in=1;bg.drawImage(T,q.i*kx,q.j*ky,kx,ky,q.i*kx,q.j*ky,kx,ky);}});
    g.save();g.translate(tx,ty);g.rotate(tr);g.drawImage(built,-tw/2,-th/2,tw,th);g.restore();
    if(u<1){D.G.forEach(q=>{if(q.in||u<q.bs)return;const k=(u-q.bs)/LIFE,e=k*k*(3-2*k),[sx,sy]=at(z.cx,z.cy,z.r0,z.w,z.h,q.u,q.v),[ex,ey]=at(tx,ty,tr,tw,th,q.u,q.v);
        const fx=sx+q.dx,fy=sy+q.dy;g.globalAlpha=Math.min(1,.15+k*1.2);g.fillStyle=q.c;const sz=Math.max(.8,(tw/D.cols)*(.5+.5*k));g.fillRect(fx+(ex-fx)*e,fy+(ey-fy)*e,sz,sz);});g.globalAlpha=1;requestAnimationFrame(step);return;}
    // whole again: put back, and the drawn picture stays over the real one until it shows, then fades
    if(!put){put=now;bg.drawImage(T,0,0);try{z.undo?.();}catch(_){}}
    const k=(now-put-z.hold)/240;if(k>=1){g.clearRect(0,0,innerWidth,innerHeight);return;}
    if(k>0){g.clearRect(0,0,innerWidth,innerHeight);g.globalAlpha=1-k;g.save();g.translate(tx,ty);g.rotate(tr);g.drawImage(built,-tw/2,-th/2,tw,th);g.restore();g.globalAlpha=1;}
    requestAnimationFrame(step);};
  requestAnimationFrame(step);return true;}
// the sound of dust: a soft high hiss going away
function sDust(v){audio();burst(0,.7,5200,.6,.05*v,'highpass');burst(.05,.5,3000,1.2,.03*v);}

window.OCHERKI_PAPER={dust,dustBack:dback,dustForget:dforget,get dusting(){return !!dz;},crumple,fallIn,fold,page,letter,giveBack,forget:()=>forget(),sheetTex,photoTex,get busy(){return looping;},get ball(){return !!ball;}};
})();
