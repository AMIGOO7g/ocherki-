// v341/v342 — «Один стол»: the camera. The frame, the brass, the keys, the medallion, the tags and the clock stand still; the
// camera draws back from the sheet to the whole book («Рукопись») and comes down onto a spread («Книга»). A press anywhere during
// the flight lands it at once. The screens are laid out unseen while the camera hangs (their own motions run at once there).
(()=>{const H=document.documentElement,shell=document.querySelector('.shell');if(!shell||!document.startViewTransition)return;
  const ORD={write:0,manuscript:1,book:2};
  const mode=()=>{if(H.classList.contains('bk-on'))return 'book';if(shell.classList.contains('is-manuscript')||H.classList.contains('rk-on'))return 'manuscript';if(document.getElementById('bookPreviewModal')?.classList.contains('open'))return 'book';return 'write';};
  const still=()=>{try{if(localStorage.getItem('oc-cam-still')==='1')return true;}catch(_){}return matchMedia('(prefers-reduced-motion: reduce)').matches;};
  let flying=false,anims=[],queued=null;

  // ——— time runs fast while the camera is in the air: the screens' own delays and motions are over almost at once ———
  const oST=window.setTimeout.bind(window),oCT=window.clearTimeout.bind(window),oRAF=window.requestAnimationFrame.bind(window),oCAF=window.cancelAnimationFrame.bind(window);
  let fast=false;
  function fastOn(){if(fast)return;fast=true;
    window.setTimeout=function(fn,d,...a){if(typeof fn!=='function')return oST(fn,d,...a);return oST(fn,Math.min(+d||0,30000)/40,...a);};
    window.requestAnimationFrame=fn=>-oST(()=>fn(performance.now()),4);
    window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  function fastOff(){if(!fast)return;fast=false;window.setTimeout=oST;window.requestAnimationFrame=oRAF;window.cancelAnimationFrame=id=>{if(id<0)oCT(-id);else oCAF(id);};}
  const keep=el=>!!(el&&el.closest&&el.closest('#vtTop,#vtClock,#vtFrame,[class*="oc-ball"]'));
  function finishAll(){let n=0;for(const a of document.getAnimations()){try{if(a.playState!=='running'&&a.playState!=='paused')continue;const t=a.effect?.getComputedTiming?.();if(!t||!isFinite(t.endTime))continue;const el=a.effect?.target;if(keep(el)||anims.includes(a)||String(a.effect?.pseudoElement||'').startsWith('::view-transition'))continue;a.finish();n++;}catch(_){}}return n;}
  // lay the new screen out while the old one stands frozen
  // the new table is shown live while the camera flies, so it need not be finished before the flight: once it is there (or after
  // a quarter of a second) the camera goes, and its last motions run out at once while the camera is still hovering
  const settle=(need,cap)=>new Promise(res=>{const t0=performance.now();let calm=0;
    (function tick(){const n=finishAll(),el=performance.now()-t0,there=need();calm=(n===0&&there)?calm+1:0;
      if((calm>=2&&el>40)||(there&&el>cap)||el>1500){res(calm>=2);return;}oST(tick,8);})();});

  // ——— v342: the camera comes closer and draws back. «Рукопись» is the whole book seen from above; «Писать» is the camera close
  // over one sheet, «Книга» close over one spread. Going up to «Рукопись» the sheet shrinks into its own cell (its other half
  // joins it — a spread), the cells round it come into view; going to «Книга» the camera comes down onto the spread of that cell.
  // The thing followed (the sheet, the spread) never leaves the eye: it is the same place on both tables ———
  const big=sel=>{let best=null,ba=0;document.querySelectorAll(sel).forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity===0)return;const a=r.width*r.height;if(a>ba){ba=a;best=r;}});return best&&{x:best.left,y:best.top,w:best.width,h:best.height};};
  function spot(m,other){if(m==='write'){const r=big('#editorPaperWrap .editor-paper')||big('.editor-paper-wrap');if(!r)return null;const h=Math.min(r.h,r.w*1.42);return {x:r.x,y:r.y,w:r.w,h};}
    if(m==='book')return big('.bk-wrap .bk-spread')||big('.bk-spread');
    const c=big('.rk-hy .hy-th.cur');if(!c)return null;
    // from the sheet: the page of the cell that holds it (the spread's other half joins it on the way)
    if(other==='write'){const right=window.__ocherkiSpreadSide!=='left';return {x:right?c.x+c.w/2:c.x,y:c.y,w:c.w/2,h:c.h};}
    return c;}
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,smooth=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k);};
  function zoom(src,dst){const W=innerWidth,Hh=innerHeight;
    if(!src)src={x:W*.3,y:Hh*.3,w:W*.4,h:Hh*.4};if(!dst)dst={x:0,y:0,w:W,h:Hh};
    const r=Math.sqrt((src.w/dst.w)*(src.h/dst.h)),sc={x:src.x+src.w/2,y:src.y+src.h/2},dc={x:dst.x+dst.w/2,y:dst.y+dst.h/2};
    const o=[],n=[];
    for(let i=0;i<=60;i++){const t=i/60,p=ease(t);const sn=Math.pow(r,1-p),so=sn/r;const P={x:sc.x+(dc.x-sc.x)*p,y:sc.y+(dc.y-sc.y)*p};
      o.push({offset:t,opacity:(1-smooth(.4,.85,p)).toFixed(3),transform:`translate(${(P.x-so*sc.x).toFixed(2)}px,${(P.y-so*sc.y).toFixed(2)}px) scale(${so.toFixed(5)})`});
      n.push({offset:t,opacity:smooth(.12,.6,p).toFixed(3),transform:`translate(${(P.x-sn*dc.x).toFixed(2)}px,${(P.y-sn*dc.y).toFixed(2)}px) scale(${sn.toFixed(5)})`});}
    return {o,n};}

  // the key that was pressed lights at once (the next table is laid out while the camera hangs), and the balloon stays where it hangs
  const keysOf=()=>[...document.querySelectorAll('#vtTop .vk[data-k]')];
  function light(to){keysOf().forEach(k=>{if(k.dataset.k==='more')return;k.style.transition='none';k.classList.toggle('on',k.dataset.k===to);});}
  function unlight(){keysOf().forEach(k=>k.style.removeProperty('transition'));}
  const balls=()=>[document.querySelector('.oc-ball-cv'),document.querySelector('.oc-ball-hit')];
  function name(on){balls().forEach((el,i)=>{if(el)el.style.viewTransitionName=on?'cam-ball'+i:'';});}
  function fly(from,to,run,done,ms){flying=true;light(to);oRAF(()=>oRAF(()=>fly2(from,to,run,done,ms)));}
  function fly2(from,to,run,done,ms){const dur=+(window.__ocCamMs||ms||1100);const src=spot(from,to);let dst=null;
    H.classList.add('cam-fly');H.dataset.camTo=to;name(true);
    let vt;try{vt=oSVT(()=>new Promise(res=>{const T0=performance.now();window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}const T1=performance.now();
      settle(()=>mode()===to&&!!spot(to,from),250).then(ok=>{dst=spot(to,from);window.__ocCamT={run:Math.round(T1-T0),settle:Math.round(performance.now()-T1)};res();
        /* what is still to come fades in by itself while the camera hangs (finished at once it popped up mid-flight) */const end=()=>{fastOff();window.__ocCam=false;};if(ok)end();else oST(end,600);});}));}
    catch(e){fastOff();window.__ocCam=false;flying=false;H.classList.remove('cam-fly');name(false);unlight();run();done&&done();return;}
    vt.ready.then(()=>{const o={duration:dur,easing:'linear',fill:'both'};
      const z=zoom(src,dst);anims=[H.animate(z.o,{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(z.n,{...o,pseudoElement:'::view-transition-new(root)'})];
      /* the new table is live: while it is still faint the camera aims again at where its cell has really come to rest */
      [120,260,420].forEach(t=>oST(()=>{if(anims.length!==2)return;const d=spot(to,from);if(!d||!dst||Math.abs(d.x-dst.x)+Math.abs(d.y-dst.y)+Math.abs(d.w-dst.w)<2)return;dst=d;const z2=zoom(src,dst);try{anims[0].effect.setKeyframes(z2.o);anims[1].effect.setKeyframes(z2.n);}catch(_){}},t));
      if(window.__ocCamPause)anims.forEach(a=>a.pause());}).catch(e=>{window.__ocCamErr=String(e);});vt.finished.catch(e=>{window.__ocCamErr=String(e);});
    vt.finished.finally(()=>{anims=[];flying=false;H.classList.remove('cam-fly');name(false);unlight();delete H.dataset.camTo;window.__ocCam=false;fastOff();
      /* the last press wins: a key pressed in flight replaces the rest of a long way */const q=queued;queued=null;if(q)q();else if(done)done();});}
  // a press during the flight lands the camera at once
  addEventListener('pointerdown',e=>{if(!flying)return;anims.forEach(a=>{try{a.finish();}catch(_){}});},true);

  // ——— every way of going from one table to another passes here ———
  function cam(target,run,ms){const from=mode();
    if(!H.classList.contains('vt')||still()||!(from in ORD)||!(target in ORD)||from===target)return run(target);
    if(flying){queued=()=>cam(target,run);anims.forEach(a=>{try{a.finish();}catch(_){}});return;}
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
  window.OC_CAM={raw:m=>raw?.(m),go:cam,mode,flying:()=>flying,anims:()=>anims};
  const wrap=()=>{const f=window.OCHERKI_SET_MODE;if(!f||f._cam)return;const g=m=>cam(m,x=>f(x));g._cam=true;g._soon=true;window.OCHERKI_SET_MODE=g;raw=f;};
  wrap();setInterval(wrap,1000);
})();
