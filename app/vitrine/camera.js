// v341/v342 — «Один стол»: the camera. The frame, the brass, the keys, the medallion, the tags and the clock stand still; the
// camera draws back from the sheet to the whole book («Рукопись») and comes down onto a spread («Книга»). A press anywhere during
// the flight lands it at once. The screens are laid out unseen while the camera hangs (their own motions run at once there).
(()=>{const H=document.documentElement,shell=document.querySelector('.shell');if(!shell||!document.startViewTransition)return;
  const ORD={write:0,manuscript:1,book:2};
  const mode=()=>{if(H.classList.contains('bk-on'))return 'book';if(shell.classList.contains('is-manuscript')||H.classList.contains('rk-on'))return 'manuscript';if(document.getElementById('bookPreviewModal')?.classList.contains('open'))return 'book';return 'write';};
  /* v355: the camera may go once the new table has come — «Рукопись» is there as soon as it is laid out, while the book is still
     putting itself away behind the picture (it waited for the book to be gone: a third of a second of standing still) */
  const at=m=>m==='manuscript'?(H.classList.contains('rk-on')||shell.classList.contains('is-manuscript')):mode()===m;
  const still=()=>{try{if(localStorage.getItem('oc-cam-still')==='1')return true;}catch(_){}return matchMedia('(prefers-reduced-motion: reduce)').matches;};
  let flying=false,anims=[],queued=null,pend=0,restW=null;addEventListener('resize',()=>{restW=null;});

  // ——— time runs fast while the camera is in the air: the screens' own delays and motions are over almost at once ———
  const oST=window.setTimeout.bind(window),oCT=window.clearTimeout.bind(window),oRAF=window.requestAnimationFrame.bind(window),oCAF=window.cancelAnimationFrame.bind(window);
  /* v352: for the author's check — the address «…index.html?cam=250» makes every flight that many ms (what is left is the constructor thinking) */
  try{const m=/[?&]cam=(\d+)/.exec((window.top||window).location.search)||/[?&]cam=(\d+)/.exec(location.search);if(m)window.__ocCamMs=Math.max(60,+m[1]);}catch(_){}
  let fast=false;
  function fastOn(){if(fast)return;fast=true;
    window.setTimeout=function(fn,d,...a){if(typeof fn!=='function')return oST(fn,d,...a);return oST(fn,Math.min(+d||0,30000)/40,...a);};
    /* v378: a frame every 16 ms, not 4 — four times a frame every loop on the page measured the whole layout anew (3–5 s of work per change of screen) */window.requestAnimationFrame=fn=>-oST(()=>fn(performance.now()),16);
    window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  function fastOff(){if(!fast)return;fast=false;window.setTimeout=oST;window.requestAnimationFrame=oRAF;window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  const keep=el=>!!(el&&el.closest&&el.closest('#vtTop,#vtClock,#vtFrame,[class*="oc-ball"]'));
  function finishAll(){let n=0;for(const a of document.getAnimations()){try{if(a.playState!=='running'&&a.playState!=='paused')continue;const t=a.effect?.getComputedTiming?.();if(!t||!isFinite(t.endTime))continue;const el=a.effect?.target;if(keep(el)||anims.includes(a)||String(a.effect?.pseudoElement||'').startsWith('::view-transition'))continue;a.finish();n++;}catch(_){}}return n;}
  // lay the new screen out while the old one stands frozen
  // the new table is shown live while the camera flies, so it need not be finished before the flight: once it is there (or after
  // a quarter of a second) the camera goes, and its last motions run out at once while the camera is still hovering
  // v342: the old table stands frozen (the clock too) only until the new one is there — not till it is calm: what is still coming
  // on it is finished at once while it is too faint to see (the first third of the flight)
  const settle=(need,cap)=>new Promise(res=>{const t0=performance.now();
    (function tick(){finishAll();const el=performance.now()-t0;if(need()||el>cap){res(true);return;}oST(tick,8);})();});

  // ——— v342: the camera comes closer and draws back. «Рукопись» is the whole book seen from above; «Писать» is the camera close
  // over one sheet, «Книга» close over one spread. Going up to «Рукопись» the sheet shrinks into its own cell (its other half
  // joins it — a spread), the cells round it come into view; going to «Книга» the camera comes down onto the spread of that cell.
  // The thing followed (the sheet, the spread) never leaves the eye: it is the same place on both tables ———
  /* v344: while the camera waits, a cell laid out but not yet shown counts (its fade-in runs out while the new table is faint) */let loose=false;
  const big=sel=>{let best=null,ba=0,be=null;document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(!loose&&(cs.visibility==='hidden'||+cs.opacity===0))return;const a=r.width*r.height;if(a>ba){ba=a;best=r;be=e;}});big.el=be;return best&&{x:best.left,y:best.top,w:best.width,h:best.height};};
  function spot(m,other){if(m==='write'){const r=big('#editorPaperWrap .editor-paper')||big('.editor-paper-wrap');if(!r)return null;const h=Math.min(r.h,r.w*1.42);return {x:r.x,y:r.y,w:r.w,h};}
    if(m==='book'){const sp=big('.bk-wrap .bk-spread')||big('.bk-spread');/* v349: to and from «Писать» the sheet's own page of the spread (the sheet lies down on it, the other page opens beside it) */if(sp&&other==='write'&&!document.querySelector('.bk-wrap .bk-spread.single')){const right=window.__ocherkiSpreadSide!=='left';return {x:right?sp.x+sp.w/2:sp.x,y:sp.y,w:sp.w/2,h:sp.h};}return sp;}
    // v342: to and from the book — the open little book on the right of «Рукопись» is the one that grows into the big one
    if(other==='book')return big('.rk-hy .hy-sp')||big('.rk-hy .hy-th.cur');
    const c=big('.rk-hy .hy-th.cur');if(!c)return null;
    // from the sheet: the page of the cell that holds it (the spread's other half joins it on the way)
    if(other==='write'){const right=window.__ocherkiSpreadSide!=='left';return {x:right?c.x+c.w/2:c.x,y:c.y,w:c.w/2,h:c.h};}
    return c;}
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  // v344: the thing followed is never lost. Drawing back (to «Рукопись») all round the sheet (or the open book) goes dark first and
  // the sheet alone, still whole, comes down into its cell; coming down (from «Рукопись») the cell itself grows into the sheet and
  // the table round it comes in after. (The old way faded both whole pictures into each other: the sheet melted half way.)
  const F=36;
  function zoom(src,dst,out,wb,ev,er){const W=innerWidth,Hh=innerHeight;
    if(!src)src={x:W*.3,y:Hh*.3,w:W*.4,h:Hh*.4};if(!dst)dst={x:0,y:0,w:W,h:Hh};
    const r=Math.sqrt((src.w/dst.w)*(src.h/dst.h)),sc={x:src.x+src.w/2,y:src.y+src.h/2},dc={x:dst.x+dst.w/2,y:dst.y+dst.h/2};
    const o=[],n=[],h=[],hO=[],Sd=dst.w/src.w;
    for(let i=0;i<=60;i++){const t=i/60,p=out==null&&!wb&&!ev?ease(t):.5-.5*Math.cos(Math.PI*t);/* v346: to and from «Писать» an even glide (the cubic one did most of its way at the very end: all came at the last moment) */const sn=Math.pow(r,1-p),so=sn/r;const P={x:sc.x+(dc.x-sc.x)*p,y:sc.y+(dc.y-sc.y)*p};
      /* v346: the two tables pass into each other while the sheet flies — never an empty table between them (the old went before the new came) */const oo=wb?1-smooth(.3,.75,p):1-smooth(.4,.85,p),no=wb?smooth(.1,.5,p):smooth(.12,.6,p);
      let oT=`translate(${(P.x-so*sc.x).toFixed(2)}px,${(P.y-so*sc.y).toFixed(2)}px) scale(${so.toFixed(5)})`,nT=`translate(${(P.x-sn*dc.x).toFixed(2)}px,${(P.y-sn*dc.y).toFixed(2)}px) scale(${sn.toFixed(5)})`,oO=oo,nO=no;
      /* v355: to and from «Писать» the tables never zoom — the one left goes, the one come to breathes a little about the cell (at most
         1.15); only the sheet (its own picture, cut out of the table by the browser) travels between the sheet's place and the cell */
      if(out===true){const g=1+(Math.min(1.15,Math.max(1,r))-1)*(1-p);oT='none';oO=1-smooth(.02,.4,p);nT=`translate(${(dc.x*(1-g)).toFixed(2)}px,${(dc.y*(1-g)).toFixed(2)}px) scale(${g.toFixed(5)})`;nO=smooth(.05,.5,p);}
      if(out===false){const g=1+(Math.min(1.15,Math.max(1,1/r))-1)*p;oT=`translate(${(sc.x*(1-g)).toFixed(2)}px,${(sc.y*(1-g)).toFixed(2)}px) scale(${g.toFixed(5)})`;oO=1-smooth(.2,.7,p);nT='none';nO=smooth(.25,.7,p);}
      o.push({offset:t,opacity:(+oO).toFixed(3),transform:oT});n.push({offset:t,opacity:(+nO).toFixed(3),transform:nT});
      if(er){/* the sheet: the part of its picture that is src comes onto dst, its size growing or shrinking evenly */const S=Math.pow(Sd,p),C={x:sc.x+(dc.x-sc.x)*p,y:sc.y+(dc.y-sc.y)*p};
        const tx=C.x-S*src.w/2-S*(src.x-er.x),ty=C.y-S*src.h/2-S*(src.y-er.y);h.push({offset:t,transform:`translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${S.toFixed(5)})`});
        /* it lies over the new table till it is in its place, then the live one under it takes over */hO.push({offset:t,opacity:(out?1-smooth(.8,.97,p):1-smooth(.5,.9,p)).toFixed(3)});}}
    return {o,n,h,hO};}

  // the key that was pressed lights at once (the next table is laid out while the camera hangs), and the balloon stays where it hangs
  const keysOf=()=>[...document.querySelectorAll('#vtTop .vk[data-k]')];
  function light(to){keysOf().forEach(k=>{if(k.dataset.k==='more')return;k.style.transition='none';k.classList.toggle('on',k.dataset.k===to);});}
  function unlight(){keysOf().forEach(k=>k.style.removeProperty('transition'));}
  const balls=()=>[document.querySelector('.oc-ball-cv'),document.querySelector('.oc-ball-hit')];
  function name(on){balls().forEach((el,i)=>{if(el)el.style.viewTransitionName=on?'cam-ball'+i:'';});}
  // and nothing on the new table slides into place after the camera has stopped («Так ляжет», its keys): they stand where they belong
  function calmOn(){clearTimeout(calmOn.t);H.classList.add('cam-calm');}
  function calmOff(){clearTimeout(calmOn.t);calmOn.t=oST(()=>H.classList.remove('cam-calm'),1000);}
  function fly(from,to,run,done,ms){flying=true;light(to);calmOn();oRAF(()=>oRAF(()=>fly2(from,to,run,done,ms)));}
  function fly2(from,to,run,done,ms){const dur=+(window.__ocCamMs||ms||700);/* v355: 0.8 → 0.7 s (the author: the flights a little quicker as the waits got shorter) *//* v353: 1.1 s → 0.8 s (the author: a little quicker, but not the jerk of 0.25 s) */const src=spot(from,to);let dst=null;if(from==='write'&&src)restW=src;
    H.classList.add('cam-fly');H.dataset.camTo=to;name(true);
    /* v347: the old table is taken as a picture for one frame only — the new one is laid out afterwards, live, under that picture
       (it was laid out inside the picture-taking: the whole screen, the clock too, stood still until it was ready). While it is
       being laid out the picture stands still over it and the clock goes on; then the camera flies */
    /* v348: nothing of an earlier flight is left on the pictures */H.getAnimations().forEach(a=>{if(String(a.effect?.pseudoElement||'').startsWith('::view-transition'))try{a.cancel();}catch(_){}});
    /* v355: the sheet (or the cell, or the book's spread) followed to and from «Писать» is taken as a picture of its own */const out=from==='write'?true:to==='write'?false:null,hero=out!=null&&src&&big.el?.isConnected?big.el:null,er=hero&&hero.getBoundingClientRect();
    if(hero)hero.style.viewTransitionName='cam-hero';
    let vt;try{vt=oSVT(()=>{if(hero)hero.style.viewTransitionName='';});}catch(e){if(hero)hero.style.viewTransitionName='';fastOff();window.__ocCam=false;flying=false;calmOff();H.classList.remove('cam-fly');name(false);unlight();run();done&&done();return;}
    let holds=[];const o={duration:dur,easing:'linear',fill:'both'};
    const go=()=>{/* v355: to and from «Писать» on the mechanics of «Рукопись» ↔ «Книга»: everything that moves is a picture moved and faded
      by the graphics card alone. (The shading round the sheet was a full-screen mask redrawn on the main thread every frame: while
      «Рукопись» laid out its cells the flight got 13 frames in a second — it stuck, then jumped.) The even glide of «Писать» stays */const ev=from==='write'||to==='write';
      const wb=(from==='write'&&to==='book')||(from==='book'&&to==='write');const hx=hero?er:null;const z=zoom(src,dst,out,wb,ev,hx);anims=[H.animate(z.o,{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(z.n,{...o,pseudoElement:'::view-transition-new(root)'})];
      if(hx)anims.push(H.animate(z.h,{...o,pseudoElement:'::view-transition-group(cam-hero)'}),H.animate(z.hO,{...o,pseudoElement:'::view-transition-old(cam-hero)'}));holds.forEach(a=>{try{a.cancel();}catch(_){}});holds=[];
      /* the new table is live: while it is still faint the camera aims again at where its cell has really come to rest */
      [120].forEach(t=>oST(()=>{if(anims.length<2||(to==='write'&&restW))return;const d=spot(to,from);if(!d||!dst||Math.abs(d.x-dst.x)+Math.abs(d.y-dst.y)+Math.abs(d.w-dst.w)<2)return;dst=d;const z2=zoom(src,dst,out,wb,ev,hx);try{anims[0].effect.setKeyframes(z2.o);anims[1].effect.setKeyframes(z2.n);if(anims[3]){anims[2].effect.setKeyframes(z2.h);anims[3].effect.setKeyframes(z2.hO);}}catch(_){}},t));
      if(rush){rush=false;hurry();}
      if(window.__ocCamPause)anims.forEach(a=>a.pause());};
    const Tc=performance.now();vt.ready.then(()=>{const Tr=performance.now();H.classList.add('cam-live');const ho={duration:60000,fill:'both'};
      holds=[H.animate([{opacity:1},{opacity:1}],{...ho,pseudoElement:'::view-transition-old(root)'}),H.animate([{opacity:0},{opacity:0}],{...ho,pseudoElement:'::view-transition-new(root)'})];
      oRAF(()=>{const T0=performance.now();window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}const T1=performance.now();
        let Tm=0,last='';settle(()=>{if(!at(to))return false;if(!Tm)Tm=performance.now();loose=true;const d=spot(to,from);loose=false;if(!d)return false;const k=[d.x,d.y,d.w,d.h].map(Math.round).join();const ok=k===last;last=k;return ok;},260).then(()=>{loose=true;dst=spot(to,from);loose=false;/* v347: «Писать» is aimed at where its sheet rests (it may still be coming back from aside) */if(to==='write'&&restW)dst=restW;window.__ocCamT={cap:Math.round(Tr-Tc),raf:Math.round(T0-Tr),run:Math.round(T1-T0),mode:Tm?Math.round(Tm-T1):-1,settle:Math.round(performance.now()-T1)};go();const Tg=performance.now(),Tt=window.__ocCamT;Tt.at=Date.now();anims[0]?.finished.then(()=>{Tt.fly=Math.round(performance.now()-Tg);}).catch(()=>{});
          const t1=performance.now();(function fin(){finishAll();if(performance.now()-t1<320)oST(fin,16);else{fastOff();window.__ocCam=false;if(from==='write'||to==='write')(function hold(){if(!flying)return;finishAll();oST(hold,120);})();/* v349: looked at five times less often (each look went through every motion on the page, each frame) */}})();});});
    }).catch(e=>{window.__ocCamErr=String(e);});vt.finished.catch(e=>{window.__ocCamErr=String(e);});
    vt.finished.finally(()=>{holds.forEach(a=>{try{a.cancel();}catch(_){}});holds=[];/* v348: the flight's own motions go with it (they stayed on, held at their end: the next flight began from the last one's end — an empty table, a swollen book — and only then flew) */anims.forEach(a=>{try{a.cancel();}catch(_){}});anims=[];flying=false;rush=false;H.classList.remove('cam-fly','cam-live');calmOff();name(false);unlight();delete H.dataset.camTo;window.__ocCam=false;fastOff();
      /* the last press wins: a key pressed in flight replaces the rest of a long way */const q=queued;queued=null;if(q)whenCalm(q);else if(done)done();});}
  // v342: a press kept for after the flight waits till the book has finished opening or closing (else the book, still coming, won)
  const calm=()=>{const s=window.__ocBkState?.();return !s||(!s.busy&&!s.wait);};
  function whenCalm(f,t0=performance.now()){if(calm()||performance.now()-t0>4000){f();return;}oST(()=>whenCalm(f,t0),40);}
  // a press during the flight lands the camera at once
  // v342: … not with a jump: the rest of the flight runs out quickly (a fifth of a second), then the next one starts
  /* v344: a press while the new table is still being laid out (the camera not yet moving) hurries the flight once it starts */let rush=false;
  const hurry=()=>{if(flying&&!anims.length)rush=true;anims.forEach(a=>{try{const T=a.effect.getComputedTiming(),left=(T.endTime||0)-(a.currentTime||0);if(left>200)a.updatePlaybackRate(Math.max(a.playbackRate,left/180));}catch(_){}});};
  addEventListener('pointerdown',e=>{if(!flying)return;if(e.target?.closest?.('#vtTop .vk'))return;hurry();},true);

  // ——— every way of going from one table to another passes here ———
  function cam(target,run,ms){if(H.classList.contains('vt')&&!flying&&!calm()){const tok=++pend;whenCalm(()=>{if(tok!==pend)return;pend=0;cam(target,run,ms);});return;}if(pend)pend=0;const from=mode();
    if(!H.classList.contains('vt')||still())return run(target);
    /* v342: in flight every press is kept for the landing — even one for the table the camera is just leaving (it was lost) */
    if(flying){queued=()=>cam(target,run);hurry();return;}
    if(!(from in ORD)||!(target in ORD)||from===target)return run(target);
    // the long way, «Писать» ↔ «Книга», goes through «Рукопись» and hovers over it
    /* v347: «Писать» ↔ «Книга» in one flight, straight (it went through «Рукопись»: two flights, twice as long) */
    /* v347: «Писать» ↔ «Книга» straight: a shorter flight (the sheet and the spread are much of a size) */const wbms=(from==='write'||target==='write')&&(from==='book'||target==='book')?600:ms;/* v353: 0.9 → 0.66 s, in step with the 0.8 s flight */
    /* v368: the curtains close, the new screen is laid out behind them, they open once it stands ready (the camera flies only where they cannot be drawn) */const D=window.OC_DRAPE,go=D?.ok?()=>drape(from,target,()=>run(target)):()=>fly(from,target,()=>run(target),null,wbms);
    if(target==='book')return prep(go);
    go();}
  /* v368: the screen is ready when it stands still and every picture on it is there (no picture coming in after the curtains open) */
  const pics=()=>{const W=innerWidth,Hh=innerHeight;/* v375: a photograph still waiting for its small copy shows an empty cell (a clear gif stands in its place) — wait for it too */for(const im of document.images){if(im.complete&&!(im.closest('.hy-fc')&&im.getAttribute('src')?.startsWith('data:image/gif')))continue;const r=im.getBoundingClientRect();if(r.width<4||r.right<0||r.left>W||r.bottom<0||r.top>Hh)continue;if(getComputedStyle(im).visibility==='hidden')continue;return false;}return true;};
  /* v380: two smooth frames, 0.2 s at most (on a 4K screen a frame often takes longer than 22 ms: it always waited to the cap) */function quiet(cb){let n=0,t=performance.now(),last=t;const t0=t;(function f(){oRAF(()=>{const x=performance.now();n=x-last<34?n+1:0;last=x;if(n>=2||x-t0>200)cb();else f();});})();}
  function drape(from,to,run){if(!document.querySelector('body>.vt-cublock')){const k=document.createElement('div');k.className='vt-cublock';k.setAttribute('aria-hidden','true');document.body.appendChild(k);}const D=window.OC_DRAPE;flying=true;light(to);calmOn();H.classList.add('vt-cu');const tC0=performance.now();let tClose=0;
    D.close(from,()=>{tClose=performance.now()-tC0;window.__ocDrapeShut=true;H.classList.add('cam-live');H.dataset.camTo=to;window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}
      let last='';const t0=performance.now();const TL=window.__ocTL=[['run',0]];const tl=k=>{if(!TL.some(x=>x[0]===k))TL.push([k,Math.round(performance.now()-t0)]);};settle(()=>{if(!at(to))return false;tl('at');if(pics())tl('pics');if((!pics()||(to==='book'&&document.querySelector('.bk-stripv')&&document.querySelector('.bk-stripv').dataset.out!=='1'))&&performance.now()-t0<2500)return false;loose=true;const d=spot(to,from);loose=false;if(!d)return performance.now()-t0>500;const k=[d.x,d.y,d.w,d.h].map(Math.round).join();const ok=k===last;last=k;return ok;},3000).then(()=>{tl('settled');
        /* v374: behind the shut curtains the screen is laid out to the end before they open: every motion is finished at once and new
           ones too, transitions are off, and they wait until nothing on the boards has changed for 0.4 s (at most 4 s) — the work
           shows ready when the cloth parts, its comings are not played to nobody */
        const t1=performance.now();let lastM=t1;H.classList.add('vt-shut');
        /* v379: only a real change in sight counts — an attribute set to the value it had, the journal, a thing off the screen or hidden
           (the little spreads of the strip filling far out of view, a counter rewritten with the same number) kept them shut to the 4 s cap */
        const seen=e=>{if(!e||keep(e)||e.closest?.('.oc-journal'))return false;try{if(e.checkVisibility&&!e.checkVisibility())return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight;}catch(_){return true;}};
        const mo=new MutationObserver(l=>{/* v383: a change seen a moment ago is enough — each record was measured on the screen (0.2 s of measuring per change of screen) */if(performance.now()-lastM<40)return;for(const m of l){if(m.type==='attributes'&&m.oldValue===m.target.getAttribute(m.attributeName))continue;if(seen(m.target.nodeType===1?m.target:m.target.parentElement)){lastM=performance.now();return;}}});
        mo.observe(document.body,{subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['class','src','hidden']});
        (function fin(){const n=finishAll(),x=performance.now();if(n)lastM=x;/* v383: 0.14 s of stillness is enough now the restyles are cheap (they were 0.2 s) */if((x-t1<120||x-lastM<140)&&x-t1<2500){oST(fin,16);return;}mo.disconnect();tl('calm');H.classList.remove('vt-shut');fastOff();window.__ocCam=false;H.classList.remove('cam-live');delete H.dataset.camTo;
          /* v369: they open only on a quiet screen — four smooth frames in a row (late work under an opening curtain made it stutter) */quiet(()=>{tl('quiet');/* v379: the journal gets each phase of the change, to measure it on the author's own computer */try{const g=k=>(TL.find(x=>x[0]===k)||[0,0])[1],f=x=>(x/1000).toFixed(1);window.OCHERKI_JOURNAL?.add('переход','→ '+({write:'Писать',manuscript:'Рукопись',book:'Книга'}[to]||to)+': до открытия штор '+f(performance.now()-t0+tClose)+' с (шторы '+f(tClose)+', новый экран '+f(g('at'))+', фото и место '+f(g('settled')-g('at'))+', тишина '+f(g('calm')-g('settled'))+', ровные кадры '+f(g('quiet')-g('calm'))+')',0);}catch(_){}window.__ocDrapeShut=false;H.classList.remove('vt-cu');D.open(to,()=>{flying=false;calmOff();unlight();const q=queued;queued=null;if(q)whenCalm(q);});});})();});});}
  // the book is laid out before the camera goes up to it (a book being laid out under a flying camera froze the flight); if that
  // takes longer than a moment the girl runs in the middle meanwhile
  /* v394: the book is laid out once, quietly, soon after the entry (in the pauses between frames), so the first «Книга» does not
     wait for it — on a slow computer that wait was the longest of all the changes */
  {let warmed=false;const H0=document.documentElement;const tick=()=>{if(warmed)return;
    if(document.getElementById('vtStart')||window.__ocEntryBusy||!H0.classList.contains('oc-barready')||flying||H0.classList.contains('vt-cu')){oST(tick,1500);return;}
    warmed=true;oST(()=>{(window.requestIdleCallback||(f=>oST(f,60)))(()=>{if(flying)return;let fresh=0;try{fresh=window.__ocherkiBook?.fresh?.()||0;}catch(_){}const steps=window.__ocherkiBookInSteps;
      if(fresh||!steps)return;try{steps(()=>{},null,true);}catch(_){}},{timeout:4000});},2500);};oST(tick,3000);}
  function prep(go){let fresh=0;try{fresh=window.__ocherkiBook?.fresh?.()||0;}catch(_){}const steps=window.__ocherkiBookInSteps;
    if(fresh||!steps)return go();
    flying=true;light('book');let shown=false;const t=oST(()=>{shown=true;window.__ocherkiGirl?.(true);},1200);
    const t0=performance.now();let gone=false;const done=()=>{if(gone)return;gone=true;oCT(t);flying=false;
      if(!shown)return go();/* she stays a second at least, and has gone before the camera goes */oST(()=>{window.__ocherkiGirl?.(false);oST(go,460);},Math.max(0,1000-(performance.now()-t0-1200)));};
    try{steps(done,null,true);}catch(_){done();}oST(done,30000);}
  // another fade asked for while the camera is in the air (the room's light, a key's own fade) would cut the flight short: it is
  // done at once instead, without a fade of its own
  const oSVT=document.startViewTransition.bind(document);
  document.startViewTransition=function(cb){if(!flying)return oSVT(cb);let p;try{p=Promise.resolve(typeof cb==='function'?cb():undefined);}catch(e){p=Promise.reject(e);}
    const d=p.then(()=>{});d.catch(()=>{});return {ready:d,finished:d,updateCallbackDone:d,skipTransition(){}};};
  let raw=null;
  // v345: the book is laid out ahead — when the hand rests (no key, no click for 2.5 s on «Писать») or as it comes over «Рукопись» /
  // «Книга» — so that going there the camera does not wait for it (the first way to «Рукопись» stood still for most of a second)
  /* v375: under the hand on «Рукопись» the small copies of the book's photographs start being made, so the strip and the little
     pages have them by the time the curtains open (it waited for them, and the cells stood empty) */
  function warmPics(){try{const T=window.OcScreen?.tiny,B=window.__ocherkiBook;if(!T||!B)return;(B.structure?.()?.sections||[]).forEach(s=>{if(s.included===false)return;(s.pages||[]).forEach(p=>(p.photos||[]).forEach(q=>{const u=q&&(q.screen||q.src);if(u)T(u);}));});}catch(_){}}
  function warm(){try{const B=window.__ocherkiBook;if(!B||flying||!H.classList.contains('vt')||mode()!=='write'||B.fresh())return;B.ready();warmPics();}catch(_){}}
  /* v346: no idle laying-out in the background any more (it ran every few seconds and slowed the leafing and the typing) — only when the hand goes to the key */
  addEventListener('pointerover',e=>{if(e.target?.closest?.('#vtTop .vk[data-k="manuscript"],#vtTop .vk[data-k="book"]'))oRAF(warm);},true);
  /* v379: as the constructor comes in, the little copies of every photograph are made at once (in the browser's background), so the first
     «Рукопись» does not wait for them behind the curtains */
  /* and the book is laid out once now, with its little spreads, so that the first «Рукопись» or «Книга» shows it at once (it was laid out
     behind the shut curtains: more than a second on a big book) */
  let warmN=0;function warmAll(){const idl=window.requestIdleCallback||(f=>oST(()=>f({timeRemaining:()=>10}),60));const again=()=>{if(++warmN<40)oST(warmAll,1000);};
    idl(()=>{try{const B=window.__ocherkiBook;if(!B||!B.structure?.()||flying||window.__ocEntryBusy||mode()!=='write'){again();return;}if(warmN<99){warmN=99;warmPics();}if(!B.fresh())B.ready();const n=B.fresh?.()||0;if(!n){warmN=0;again();return;}let k=0;
      (function th(dl){if(flying)return;if(window.__ocEntryBusy){oST(()=>idl(th,{timeout:2000}),600);return;}try{while(k<n&&dl.timeRemaining()>6){B.thumb?.(k);k++;}}catch(_){return;}if(k<n)idl(th,{timeout:2000});})({timeRemaining:()=>0});
    }catch(_){}},{timeout:2500});}
  /* v384: the book is laid out once the entry has wholly come (the curtains come sooner now: its work fell on the sliding sheet and tab) */let warmGo=false;const warmOnce=d=>{if(warmGo)return;warmGo=true;oST(warmAll,d);};addEventListener('vt-entry-done',()=>warmOnce(1200),{once:true});/* plan 6: or earlier, while the greeting waits for the press */addEventListener('vt-greet-idle',()=>warmOnce(0),{once:true});
  window.OC_CAM={raw:m=>raw?.(m),go:cam,mode,flying:()=>flying||pend>0,anims:()=>anims};
  const wrap=()=>{const f=window.OCHERKI_SET_MODE;if(!f||f._cam)return;const g=m=>cam(m,x=>f(x));g._cam=true;g._soon=true;window.OCHERKI_SET_MODE=g;raw=f;};
  wrap();setInterval(wrap,1000);
})();
