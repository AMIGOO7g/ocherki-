// v368 — the curtains. They hang where the still curtains hung (the same width on each screen) and between the screens they
// close: the top runs first, the hem follows and swings a little; the fabric travels with its folds. The new screen is laid out
// behind them, and they open only once it stands ready. The lamps, the keys, the medallion and the clock stay in front of them;
// top and hem go on under the mat. Drawn by the graphics card: at rest the picture is drawn once and stands.
// v381: the drawing lives in curtain-worker.js — in a worker when the browser can hand it the canvas, so the page's work behind
// the closed curtains no longer holds up their movement (the swing as they meet stuttered); else on the page, as before.
(()=>{const H=document.documentElement;if(window.OC_DRAPE)return;
  const cv=document.createElement('canvas');cv.className='vt-drape';cv.setAttribute('aria-hidden','true');
  {let t=null;try{t=document.createElement('canvas').getContext('webgl');}catch(_){}if(!t)return;}
  const oST=window.setTimeout.bind(window),oRAF=window.requestAnimationFrame.bind(window);
  const src=document.currentScript?.src||location.href;
  const wurl=new URL('curtain-worker.js?v=20261230-v418',src).href;
  let port=null;const post=(m,tr)=>{try{port&&port.postMessage(m,tr||[]);}catch(_){}};
  /* v379: between the screens the cloth moves faster. v381: the swing back as they meet is there again (v380 took it away —
     «как железные ставни»); drawn away from the page, it no longer stutters */
  const SC=1.5,SO=1.78,ZC=y=>.72+(.62-.72)*y;
  // the width each screen keeps the curtains at (the still curtains' widths)
  const REST={write:250,book:250,manuscript:160};
  const mode=()=>H.dataset.vtm in REST?H.dataset.vtm:'write';
  const base=new URL('../../assets/vitrine/',src).href;
  let ready=false;
  // the picture: its size follows the screen (sharp on a 4K screen, never more than it needs)
  let W=0,Hh=0,sk='';
  function size(){const w=innerWidth,h=innerHeight;let k=1;try{const fe=window.frameElement;if(fe)k=fe.getBoundingClientRect().width/w||1;}catch(_){}
    const d=Math.min(3200/w,Math.max(.5,k*(window.devicePixelRatio||1)));const bw=Math.round(w*d),bh=Math.round(h*d);
    W=w;Hh=h;const kk=[w,h,bw,bh].join('x');if(kk!==sk){sk=kk;post({size:{W:w,H:h,bw,bh}});}}
  let st={t0c:-100,t0o:-100,wF:250,wT:250};let anim=false,hold=false;
  const now=()=>performance.now()/1000;
  /* what the drawing needs from the page: the size, the light, the lamps (the evening light sits round each lamp) */
  function lamps(){const lm=[...document.querySelectorAll('#vtFrame .vt-lamp')].map(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.bottom-r.width/2];});
    const L1=lm[0]||[-9999,-9999],L2=lm[1]||L1;return {L:[L1[0],L1[1],L2[0],L2[1]],lr:W*230/2133};}
  function send(m){if(!ready)return;size();post(Object.assign({green:H.dataset.vt==='g',lamps:lamps(),st,anim,hold},m||{}));}
  const draw=t=>send({draw:t});
  /* the two halves meet on the medallion's line: the left one reaches past it under the right one */const WC=s=>W/2+W*(s<0?44:6)/1600;
  function rest(){if(anim||!entered)return;const w=REST[mode()];st={t0c:-100,t0o:-100,wF:w,wT:w};draw(0);}
  // the same spring as in the drawing, to know when the two halves are wholly shut (no gap along the whole height)
  const spring=(x,z)=>{if(x<=0)return 0;const w=7.2,s=Math.sqrt(1-z*z);return 1-Math.exp(-z*w*x)*(Math.cos(w*s*x)+z/s*Math.sin(w*s*x));};
  function shutAfter(wF){const thr=(W-2*wF+W*8/1600)/(WC(-1)+WC(1)-2*wF);let last=0;
    for(let t=0;t<4;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,ZC(y));if(c<thr){last=t;break;}}}return last+1/60;}
  function settledAfter(){const wC=WC(-1),wT=st.wT;let last=0;
    for(let t=0;t<5;t+=1/60){for(let j=0;j<=10;j++){const y=j/10,o=spring((t-0.24*Math.pow(y,1.2))/1.05,0.72+(0.62-0.72)*y);if(Math.abs(1-o)*(wC-wT)>0.4){last=t;break;}}}return last+1/30;}
  // v369: the moment the closed curtains have wholly stopped swinging
  function stillAfter(wF){const wc=WC(1),dw=wc-wF,lo=wF-dw*0.06,hi=wc+dw*0.06;let last=0;
    for(let t=0;t<5;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,ZC(y));const w=Math.min(hi,Math.max(lo,wF+dw*c));if(Math.abs(w-wc)>2){last=t;break;}}}return last+1/30;}
  /* v373: when the constructor has come in, the curtains slide out from both sides to their place with the same swing as when they
     close (they used to appear from nowhere) */
  let entered=false;
  function enter(){if(entered)return;size();const w=REST[mode()];anim=true;st={t0c:now(),t0o:1e9,wF:0,wT:w,wc:w};hold=false;run();
    /* v382: the sheet starts to come while the curtains are still settling (it waited until they had wholly stopped) */const t=stillAfterTo(w);oST(()=>{try{dispatchEvent(new Event('vt-drape-in'));}catch(_){}},t*450);const s0=st;oST(()=>{entered=true;if(st!==s0)return;/* a close came meanwhile: it owns the curtains now */anim=false;rest();},t*1000);}
  function stillAfterTo(w){let last=0;for(let t=0;t<5;t+=1/120){for(let j=0;j<=10;j++){const y=j/10,c=spring((t-0.24*Math.pow(y,1.2))/0.95,0.72+(0.62-0.72)*y);if(Math.abs(1-c)*w>0.4){last=t;break;}}}return last+1/30;}
  function run(){send({});}
  const API={ok:false,
    // close over the screen; cb once wholly shut
    close(from,cb){if(!entered){entered=true;anim=false;try{dispatchEvent(new Event('vt-drape-in'));}catch(_){}}size();const w=REST[from]||REST[mode()];anim=true;H.classList.add('vt-drape-go');st={t0c:now(),t0o:1e9,wF:w,wT:w,sc:SC};hold=false;run();
      /* v379: the new screen is put behind them the moment they meet; their swing goes on undisturbed in the drawing */const t=shutAfter(w)/SC+.03,ts=stillAfter(w)/SC;oST(()=>{try{cb&&cb();}catch(e){console.error(e);}},t*1000);oST(()=>{if(st.t0o>1e8){hold=true;send({draw:'now'});}},ts*1000);},
    // open onto the screen that is laid out behind; cb once still
    open(to,cb){size();hold=false;/* v395: the screen behind may light up what it wants seen (the Рукопись's «я здесь») as they part */try{dispatchEvent(new Event('vt-drape-open'));}catch(_){}st=Object.assign({},st,{wT:REST[to]||REST[mode()],t0o:now()});run();const t=settledAfter()/SO;
      oST(()=>{anim=false;H.classList.remove('vt-drape-go');rest();cb&&cb();},t*1000);},
    busy:()=>anim,
    /* v411: the cinema's dark-hall cloth comes over (on) or goes (off) over ms */
    cine(on,ms){send({cine:!!on,cineMs:ms||3500});}};
  window.OC_DRAPE=API;
  const go=()=>{ready=true;API.ok=true;H.classList.add('vt-drape-on');st={t0c:-100,t0o:-100,wF:0,wT:0,wc:0};draw(0);
    /* v386: the 60 s safety counts from leaving the start page (on a long wait there it fired beneath it, and lamps, curtains and book came at once) */let t0=performance.now();const wait=()=>{if(document.getElementById('vtStart'))t0=performance.now();if((!document.getElementById('vtStart')&&H.classList.contains('oc-shown')&&(window.__vtLampsIn||(!H.classList.contains('vt-full')&&!H.classList.contains('vt-clip')))&&!H.classList.contains('vt-nv')&&/* v384: only once the cloth can be seen — it slid out hidden and then just appeared */(cv.checkVisibility?cv.checkVisibility({visibilityProperty:true}):getComputedStyle(cv).visibility==='visible'))||performance.now()-t0>60000)oST(enter,80);else oST(wait,120);};wait();};
  const onMsg=e=>{const m=e.data||{};if(m.ready)go();else if(m.fail)console.warn('drape',m.fail);};
  /* on the page: the same drawing, run here (a browser that cannot give a canvas to a worker) */
  const onPage=()=>{fetch(wurl).then(r=>r.text()).then(code=>{const fake={postMessage:d=>onMsg({data:d}),requestAnimationFrame:oRAF,onmessage:null};
      new Function('self',code)(fake);port={postMessage:m=>{fake.onmessage&&fake.onmessage({data:m});}};window.__ocDrapeWhere='page';
      post({init:true,canvas:cv,base,origin:performance.timeOrigin});}).catch(e=>console.warn('drape',e));};
  const put=()=>{if(!document.body){setTimeout(put,30);return;}document.body.appendChild(cv);
    let wk=null;if(cv.transferControlToOffscreen&&window.Worker){try{wk=new Worker(wurl);}catch(_){wk=null;}}
    if(!wk){onPage();return;}
    /* the worker must answer before the canvas is handed over (once handed, the page can no longer draw on it) */
    let ok=false;const fall=()=>{if(ok)return;ok=true;try{wk.terminate();}catch(_){}onPage();};
    wk.onmessage=e=>{if(e.data&&e.data.pong&&!ok){ok=true;wk.onmessage=onMsg;port=wk;window.__ocDrapeWhere='worker';const oc=cv.transferControlToOffscreen();post({init:true,canvas:oc,base,origin:performance.timeOrigin},[oc]);}};
    wk.onerror=fall;wk.postMessage({ping:1});oST(fall,4000);};
  put();
  // a new light (the lamp), a new screen without the curtains (moved by the keys of the sheet), a new size: drawn again at rest
  new MutationObserver(()=>{if(!anim)rest();else send({});}).observe(H,{attributes:true,attributeFilter:['data-vt','data-vtd','data-vtm']});
  addEventListener('resize',()=>{if(!anim)rest();});
  try{window.parent?.addEventListener?.('resize',()=>setTimeout(()=>{if(!anim)rest();},60));}catch(_){}
})();
