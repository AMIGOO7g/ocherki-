// v341 — «Один стол»: the camera on a tripod. The frame, the brass, the keys, the medallion, the tags and the clock stand still;
// the three tables lie one above another — «Писать» below, «Рукопись» in the middle, «Книга» on top — and the camera rides
// between them: it lifts off (draws back a little), hangs a moment, flies and lands. A press anywhere during the flight lands it
// at once. The screens themselves are laid out unseen while the camera is in the air (their own motions run at once there).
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

  // ——— the path of the camera: lift-off, a breath of hovering, the flight, the landing ———
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3);
  function path(t){let y,s;const S=.91;
    if(t<.2){const k=ease(t/.2);s=1-(1-.925)*k;y=.03*k;}
    else if(t<.32){const k=(t-.2)/.12;s=.925-(.925-S)*k;y=.03+.025*k;}
    else if(t<.86){const k=ease((t-.32)/.54);s=S;y=.055+(.985-.055)*k;}
    else{const k=out((t-.86)/.14);s=S+(1-S)*k;y=.985+.015*k;}
    return {y,s};}
  function frames(dir,which){const h=innerHeight,D=h*1.1,f=[];
    for(let i=0;i<=48;i++){const t=i/48,{y,s}=path(t),cam=y*D*dir;const w=which==='old'?0:-D*dir;
      f.push({transform:`translateY(${((w+cam)*s).toFixed(2)}px) scale(${s.toFixed(4)})`,offset:t});}
    return f;}

  // the key that was pressed lights at once (the next table is laid out while the camera hangs), and the balloon stays where it hangs
  const keysOf=()=>[...document.querySelectorAll('#vtTop .vk[data-k]')];
  function light(to){keysOf().forEach(k=>{if(k.dataset.k==='more')return;k.style.transition='none';k.classList.toggle('on',k.dataset.k===to);});}
  function unlight(){keysOf().forEach(k=>k.style.removeProperty('transition'));}
  const balls=()=>[document.querySelector('.oc-ball-cv'),document.querySelector('.oc-ball-hit')];
  function name(on){balls().forEach((el,i)=>{if(el)el.style.viewTransitionName=on?'cam-ball'+i:'';});}
  function fly(from,to,run,done,ms){flying=true;light(to);oRAF(()=>oRAF(()=>fly2(from,to,run,done,ms)));}
  function fly2(from,to,run,done,ms){const dir=ORD[to]>ORD[from]?1:-1,dur=+(window.__ocCamMs||ms||950);
    H.classList.add('cam-fly');H.dataset.camTo=to;name(true);
    let vt;try{vt=oSVT(()=>new Promise(res=>{const T0=performance.now();window.__ocCam=true;fastOn();try{run();}catch(e){console.error(e);}const T1=performance.now();
      settle(()=>mode()===to,250).then(ok=>{window.__ocCamT={run:Math.round(T1-T0),settle:Math.round(performance.now()-T1)};res();
        /* what is still to come fades in by itself while the camera hangs (finished at once it popped up mid-flight) */const end=()=>{fastOff();window.__ocCam=false;};if(ok)end();else oST(end,600);});}));}
    catch(e){fastOff();window.__ocCam=false;flying=false;H.classList.remove('cam-fly');name(false);unlight();run();done&&done();return;}
    vt.ready.then(()=>{const o={duration:dur,easing:'linear',fill:'both'};
      anims=[H.animate(frames(dir,'old'),{...o,pseudoElement:'::view-transition-old(root)'}),H.animate(frames(dir,'new'),{...o,pseudoElement:'::view-transition-new(root)'})];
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
