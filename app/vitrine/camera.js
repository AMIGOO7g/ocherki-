// v341/v342 — «Один стол»: the camera. The frame, the brass, the keys, the medallion, the tags and the clock stand still; the
// camera draws back from the sheet to the whole book («Рукопись») and comes down onto a spread («Книга»). A press anywhere during
// the flight lands it at once. The screens are laid out unseen while the camera hangs (their own motions run at once there).
(()=>{const H=document.documentElement,shell=document.querySelector('.shell');if(!shell||!document.startViewTransition)return;
  const ORD={write:0,manuscript:1,book:2};
  const mode=()=>{if(H.classList.contains('bk-on'))return 'book';if(shell.classList.contains('is-manuscript')||H.classList.contains('rk-on'))return 'manuscript';if(document.getElementById('bookPreviewModal')?.classList.contains('open'))return 'book';return 'write';};
  const still=()=>{try{if(localStorage.getItem('oc-cam-still')==='1')return true;}catch(_){}return matchMedia('(prefers-reduced-motion: reduce)').matches;};
  let flying=false,anims=[],queued=null,pend=0;

  // ——— time runs fast while the camera is in the air: the screens' own delays and motions are over almost at once ———
  const oST=window.setTimeout.bind(window),oCT=window.clearTimeout.bind(window),oRAF=window.requestAnimationFrame.bind(window),oCAF=window.cancelAnimationFrame.bind(window);
  let fast=false;
  function fastOn(){if(fast)return;fast=true;
    window.setTimeout=function(fn,d,...a){if(typeof fn!=='function')return oST(fn,d,...a);return oST(fn,Math.min(+d||0,30000)/40,...a);};
    /* v344: the screens' frame loops run all together, a frame every 12 ms (each ran on its own every 4 ms and each measured the page
       anew after the others had moved it — most of the frozen moment went on that) */
    window.requestAnimationFrame=fn=>{const id=--rqN;rq.set(id,fn);if(!rqT)rqT=oST(rqFlush,12);return id;};
    window.cancelAnimationFrame=id=>{if(id<0)rq.delete(id);else oCAF(id);};}
  const rq=new Map();let rqN=0,rqT=0;
  function rqFlush(){rqT=0;const now=performance.now(),list=[...rq.values()];rq.clear();for(const fn of list){try{fn(now);}catch(e){console.error(e);}}if(rq.size&&fast)rqT=oST(rqFlush,12);}
  function fastOff(){if(!fast)return;fast=false;window.setTimeout=oST;window.requestAnimationFrame=oRAF;window.cancelAnimationFrame=id=>{if(id<0)rq.delete(id);else oCAF(id);};
    /* the frame loops still waiting go on with the real frames */if(rq.size){const list=[...rq.values()];rq.clear();oCT(rqT);rqT=0;oRAF(t=>list.forEach(fn=>{try{fn(t);}catch(e){console.error(e);}}));}}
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
  const big=sel=>{let best=null,ba=0;document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(!loose&&(cs.visibility==='hidden'||+cs.opacity===0))return;const a=r.width*r.height;if(a>ba){ba=a;best=r;}});return best&&{x:best.left,y:best.top,w:best.width,h:best.height};};
  function spot(m,other){if(m==='write'){const r=big('#editorPaperWrap .editor-paper')||big('.editor-paper-wrap');if(!r)return null;const h=Math.min(r.h,r.w*1.42);return {x:r.x,y:r.y,w:r.w,h};}
    if(m==='book')return big('.bk-wrap .bk-spread')||big('.bk-spread');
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
  function heroVars(r){if(!r){H.style.removeProperty('--cam-hx0');return;}const set=(k,v)=>H.style.setProperty(k,v.toFixed(1)+'px');set('--cam-hx0',r.x);set('--cam-hx1',r.x+r.w);set('--cam-hy0',r.y);set('--cam-hy1',r.y+r.h);}
  function zoom(src,dst,out){const W=innerWidth,Hh=innerHeight;
    if(!src)src={x:W*.3,y:Hh*.3,w:W*.4,h:Hh*.4};if(!dst)dst={x:0,y:0,w:W,h:Hh};
    const r=Math.sqrt((src.w/dst.w)*(src.h/dst.h)),sc={x:src.x+src.w/2,y:src.y+src.h/2},dc={x:dst.x+dst.w/2,y:dst.y+dst.h/2};
    const o=[],n=[];
    for(let i=0;i<=60;i++){const t=i/60,p=ease(t);const sn=Math.pow(r,1-p),so=sn/r;const P={x:sc.x+(dc.x-sc.x)*p,y:sc.y+(dc.y-sc.y)*p};
      const oo=out?1-smooth(.78,.97,p):1-smooth(.5,.9,p),no=out?smooth(.1,.5,p):smooth(0,.12,p);
      const ok=out?1-smooth(.04,.42,p):1,nk=out?1:smooth(.45,.9,p);
      o.push({offset:t,opacity:oo.toFixed(3),'--cam-k':ok.toFixed(3),transform:`translate(${(P.x-so*sc.x).toFixed(2)}px,${(P.y-so*sc.y).toFixed(2)}px) scale(${so.toFixed(5)})`});
      n.push({offset:t,opacity:no.toFixed(3),'--cam-k':nk.toFixed(3),transform:`translate(${(P.x-sn*dc.x).toFixed(2)}px,${(P.y-sn*dc.y).toFixed(2)}px) scale(${sn.toFixed(5)})`});}
    return {o,n};}
  try{CSS.registerProperty({name:'--cam-k',syntax:'<number>',inherits:false,initialValue:'1'});}catch(_){}

  // the key that was pressed lights at once (the next table is laid out while the camera hangs), and the balloon stays where it hangs
  const keysOf=()=>[...document.querySelectorAll('#vtTop .vk[data-k]')];
  function light(to){keysOf().forEach(k=>{if(k.dataset.k==='more')return;k.style.transition='none';k.classList.toggle('on',k.dataset.k===to);});}
  function unlight(){keysOf().forEach(k=>k.style.removeProperty('transition'));}
  const balls=()=>[document.querySelector('.oc-ball-cv'),document.querySelector('.oc-ball-hit')];
  function name(on){balls().forEach((el,i)=>{if(el)el.style.viewTransitionName=on?'cam-ball'+i:'';});}
  // v344: the light from the window does not travel with the table: the light lying on the paper (the sheet's, the spreads') goes
  // out in a blink before the camera moves and comes back slowly once it has stopped; the window's own light in the frame stays
  const sheetDocs=()=>[...document.querySelectorAll('iframe')].map(f=>{try{return f.contentDocument;}catch(_){return null;}}).filter(d=>d&&d.documentElement);
  function dim(on){const k=on?'cam-dim':'cam-undim';[document,...sheetDocs()].forEach(d=>{const h=d.documentElement;
    if(d!==document&&!d.getElementById('camDimCss')){const st=d.createElement('style');st.id='camDimCss';st.textContent='html.cam-dim :is(.lt-dm,.lt-em){opacity:0!important;transition:opacity .14s linear!important}html.cam-undim :is(.lt-dm,.lt-em){transition:opacity .7s ease!important}';(d.head||h).appendChild(st);}
    h.classList.remove('cam-dim','cam-undim');h.classList.add(k);});
    clearTimeout(dim.t);if(!on)dim.t=oST(()=>[document,...sheetDocs()].forEach(d=>d.documentElement.classList.remove('cam-undim')),800);}
  // and nothing on the new table slides into place after the camera has stopped («Так ляжет», its keys): they stand where they belong
  function calmOn(){clearTimeout(calmOn.t);H.classList.add('cam-calm');}
  function calmOff(){clearTimeout(calmOn.t);calmOn.t=oST(()=>H.classList.remove('cam-calm'),1000);}
  function fly(from,to,run,done,ms){flying=true;light(to);calmOn();dim(true);oST(()=>oRAF(()=>fly2(from,to,run,done,ms)),140);}
  function fly2(from,to,run,done,ms){const dur=+(window.__ocCamMs||ms||1100);const src=spot(from,to);let dst=null;
    H.classList.add('cam-fly');H.dataset.camTo=to;name(true);
    let vt;try{vt=oSVT(()=>new Promise(res=>{const T0=performance.now();window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}const T1=performance.now();
      let Tm=0;settle(()=>{if(mode()!==to)return false;if(!Tm)Tm=performance.now();loose=true;const ok=!!spot(to,from);loose=false;return ok;},220).then(()=>{dst=spot(to,from);window.__ocCamT={run:Math.round(T1-T0),mode:Tm?Math.round(Tm-T1):-1,settle:Math.round(performance.now()-T1)};res();
        /* what is still to come runs out at once while the new table is too faint to be seen, then nothing is hurried any more */const t1=performance.now();(function fin(){finishAll();if(performance.now()-t1<320)oST(fin,16);else{fastOff();window.__ocCam=false;}})();});}));}
    catch(e){fastOff();window.__ocCam=false;flying=false;dim(false);calmOff();H.classList.remove('cam-fly');name(false);unlight();run();done&&done();return;}
    vt.ready.then(()=>{const o={duration:dur,easing:'linear',fill:'both'};
      const out=to==='manuscript';H.classList.toggle('cam-out',out);H.classList.toggle('cam-in',!out);heroVars(out?src:dst);
      const z=zoom(src,dst,out);anims=[H.animate(z.o,{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(z.n,{...o,pseudoElement:'::view-transition-new(root)'})];
      /* the new table is live: while it is still faint the camera aims again at where its cell has really come to rest */
      [120,260,420].forEach(t=>oST(()=>{if(anims.length!==2)return;const d=spot(to,from);if(!d||!dst||Math.abs(d.x-dst.x)+Math.abs(d.y-dst.y)+Math.abs(d.w-dst.w)<2)return;dst=d;if(!out)heroVars(dst);const z2=zoom(src,dst,out);try{anims[0].effect.setKeyframes(z2.o);anims[1].effect.setKeyframes(z2.n);}catch(_){}},t));
      if(rush){rush=false;hurry();}
      if(window.__ocCamPause)anims.forEach(a=>a.pause());}).catch(e=>{window.__ocCamErr=String(e);});vt.finished.catch(e=>{window.__ocCamErr=String(e);});
    vt.finished.finally(()=>{anims=[];flying=false;rush=false;H.classList.remove('cam-fly','cam-out','cam-in');heroVars(null);dim(false);calmOff();name(false);unlight();delete H.dataset.camTo;window.__ocCam=false;fastOff();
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
    if(Math.abs(ORD[target]-ORD[from])===2){fly(from,'manuscript',()=>run('manuscript'),()=>oST(()=>cam(target,run,800),120),800);return;}
    if(target==='book')return prep(()=>fly(from,target,()=>run(target),null,ms));
    fly(from,target,()=>run(target),null,ms);}
  // the book is laid out before the camera goes up to it (a book being laid out under a flying camera froze the flight); if that
  // takes longer than a moment the girl runs in the middle meanwhile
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
  window.OC_CAM={raw:m=>raw?.(m),go:cam,mode,flying:()=>flying||pend>0,anims:()=>anims};
  const wrap=()=>{const f=window.OCHERKI_SET_MODE;if(!f||f._cam)return;const g=m=>cam(m,x=>f(x));g._cam=true;g._soon=true;window.OCHERKI_SET_MODE=g;raw=f;};
  wrap();setInterval(wrap,1000);
})();
